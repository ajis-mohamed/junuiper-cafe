import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function CoffeeSteam() {
  const holder = useRef(null)

  useEffect(() => {
    const node = holder.current
    if (!node || !window.WebGLRenderingContext) return undefined

    let renderer
    try {
      const scene = new THREE.Scene()
      let camera
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      node.appendChild(renderer.domElement)

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const count = window.innerWidth < 700 ? 36 : 72
      const positions = new Float32Array(count * 3)
      const life = new Float32Array(count)
      const seed = new Float32Array(count)
      const size = new Float32Array(count)
      const phase = new Float32Array(count)

      for (let i = 0; i < count; i += 1) {
        life[i] = i / count
        seed[i] = Math.random()
        size[i] = 8 + Math.random() * 14
        phase[i] = Math.random() * Math.PI * 2
        positions[i * 3] = 0
        positions[i * 3 + 1] = 0
        positions[i * 3 + 2] = 0
      }

      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geometry.setAttribute('aLife', new THREE.BufferAttribute(life, 1))
      geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
      geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
      geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))

      const material = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        vertexShader: `
          attribute float aLife;
          attribute float aSeed;
          attribute float aSize;
          attribute float aPhase;
          uniform float uTime;
          varying float vLife;
          varying float vSeed;
          void main() {
            vLife = fract(aLife + uTime * 0.038);
            vSeed = aSeed;
            float y = vLife;
            float curl = sin(y * 8.0 + uTime * 0.68 + aPhase) * (7.0 + aSeed * 9.0);
            curl += sin(y * 15.0 + aPhase * 1.4) * 3.0;
            vec3 drift = vec3(curl + (aSeed - 0.5) * 8.0 * y, y * 230.0, 0.0);
            vec4 mv = modelViewMatrix * vec4(drift, 1.0);
            gl_PointSize = aSize * mix(0.9, 2.0, y);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying float vLife;
          varying float vSeed;
          void main() {
            vec2 p = gl_PointCoord * 2.0 - 1.0;
            float radius = dot(p, p);
            if (radius > 1.0) discard;
            float feather = 1.0 - smoothstep(0.15, 1.0, radius);
            float fadeIn = smoothstep(0.0, 0.12, vLife);
            float fadeOut = 1.0 - smoothstep(0.48, 1.0, vLife);
            float alpha = feather * fadeIn * fadeOut * (0.12 + vSeed * 0.08);
            gl_FragColor = vec4(1.0, 0.985, 0.94, alpha);
          }
        `,
      })

      const points = new THREE.Points(geometry, material)
      scene.add(points)

      const resize = () => {
        const rect = node.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.setSize(rect.width, rect.height, false)
        camera = new THREE.OrthographicCamera(-rect.width / 2, rect.width / 2, rect.height / 2, -rect.height / 2, -100, 100)

        const mobile = rect.width < 700
        const emitterX = rect.width * (mobile ? 0.73 : 0.78)
        const emitterY = rect.height * (mobile ? 0.34 : 0.18)
        points.position.set(emitterX - rect.width / 2, rect.height / 2 - emitterY, 0)
      }

      const resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(node)
      resize()

      let frame
      const startedAt = performance.now()
      const animate = () => {
        frame = requestAnimationFrame(animate)
        material.uniforms.uTime.value = (performance.now() - startedAt) / 1000
        renderer.render(scene, camera)
      }

      if (!reducedMotion) animate()
      else renderer.render(scene, camera)

      return () => {
        cancelAnimationFrame(frame)
        resizeObserver.disconnect()
        geometry.dispose()
        material.dispose()
        renderer.dispose()
        node.replaceChildren()
      }
    } catch {
      if (renderer) renderer.dispose()
      return undefined
    }
  }, [])

  return <div ref={holder} className="coffee-steam" aria-hidden="true" />
}
