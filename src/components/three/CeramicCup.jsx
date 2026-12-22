import { Component, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

class ErrorBoundary extends Component { constructor(props) { super(props); this.state = { error: false } } static getDerivedStateFromError() { return { error: true } } render() { return this.state.error ? this.props.fallback : this.props.children } }
function Scene() {
  const holder = useRef(null); const [failed] = useState(() => typeof window === 'undefined' || !window.WebGLRenderingContext)
  useEffect(() => {
    const node = holder.current; if (!node || !window.WebGLRenderingContext) return undefined
    let renderer
    try {
      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(32, 1, .1, 100)
      camera.position.set(0, 1.25, 8)
      const cup = new THREE.Group(); scene.add(cup)
      cup.scale.setScalar(1.12)
      cup.position.set(2.15, -.08, 0)
      cup.rotation.set(-.04, -.18, -.14)
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFShadowMap
      node.appendChild(renderer.domElement)
      const bodyMaterial = new THREE.MeshStandardMaterial({ color: '#f1eee7', roughness: .74, metalness: 0 })
      const sleeveCanvas = document.createElement('canvas')
      sleeveCanvas.width = 1024
      sleeveCanvas.height = 512
      const sleeveContext = sleeveCanvas.getContext('2d')
      sleeveContext.fillStyle = '#b8936a'
      sleeveContext.fillRect(0, 0, sleeveCanvas.width, sleeveCanvas.height)
      for (let i = 0; i < 1800; i += 1) {
        const shade = 150 + Math.floor(Math.random() * 48)
        sleeveContext.fillStyle = `rgba(${shade},${shade - 18},${shade - 38},${0.025 + Math.random() * 0.055})`
        sleeveContext.fillRect(Math.random() * 1024, Math.random() * 512, 1 + Math.random() * 3, 1 + Math.random() * 2)
      }
      sleeveContext.fillStyle = '#4e3b2e'
      sleeveContext.globalAlpha = .86
      sleeveContext.font = '600 132px Georgia, serif'
      sleeveContext.textAlign = 'center'
      sleeveContext.textBaseline = 'middle'
      sleeveContext.shadowColor = 'rgba(255,246,226,.45)'
      sleeveContext.shadowOffsetY = -2
      sleeveContext.fillText('Juniper', 512, 270)
      sleeveContext.globalAlpha = .32
      sleeveContext.fillStyle = '#2f241b'
      sleeveContext.font = '500 24px Georgia, serif'
      sleeveContext.fillText('COFFEE  ·  CAFÉ', 512, 372)
      const sleeveTexture = new THREE.CanvasTexture(sleeveCanvas)
      sleeveTexture.colorSpace = THREE.SRGBColorSpace
      sleeveTexture.wrapS = THREE.RepeatWrapping
      sleeveTexture.anisotropy = renderer.capabilities.getMaxAnisotropy()
      const sleeveMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', map: sleeveTexture, roughness: .92, metalness: 0 })
      const lidMaterial = new THREE.MeshPhysicalMaterial({ color: '#222426', roughness: .24, metalness: .12, clearcoat: .7, clearcoatRoughness: .18 })
      const lipMaterial = new THREE.MeshPhysicalMaterial({ color: '#141617', roughness: .28, metalness: .16, clearcoat: .55 })

      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.08, .82, 2.65, 64, 8, false), bodyMaterial)
      body.position.y = .48
      body.castShadow = true
      cup.add(body)

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(.98, .78, 1.28, 64, 6, false), sleeveMaterial)
      sleeve.position.y = .42
      sleeve.castShadow = true
      cup.add(sleeve)
      for (const y of [-.28, .99]) {
        const lip = new THREE.Mesh(new THREE.TorusGeometry(y < 0 ? .79 : .98, .018, 8, 64), sleeveMaterial)
        lip.rotation.x = Math.PI / 2
        lip.position.y = y
        cup.add(lip)
      }

      const lidBase = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.09, .17, 64), lipMaterial)
      lidBase.position.y = 1.88
      lidBase.castShadow = true
      cup.add(lidBase)
      const lidRing = new THREE.Mesh(new THREE.TorusGeometry(1.105, .055, 12, 64), lidMaterial)
      lidRing.rotation.x = Math.PI / 2
      lidRing.position.y = 2.0
      cup.add(lidRing)
      const lidTop = new THREE.Mesh(new THREE.CylinderGeometry(.99, 1.09, .11, 64), lidMaterial)
      lidTop.position.y = 2.02
      lidTop.castShadow = true
      cup.add(lidTop)
      const spout = new THREE.Mesh(new THREE.BoxGeometry(.42, .11, .22, 3, 1, 1), lidMaterial)
      spout.position.set(.46, 2.12, .66)
      spout.rotation.z = -.08
      spout.rotation.x = -.12
      spout.castShadow = true
      cup.add(spout)

      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(1.45, 64),
        new THREE.MeshBasicMaterial({ color: '#8d7967', transparent: true, opacity: .16, depthWrite: false })
      )
      shadow.rotation.x = -Math.PI / 2
      shadow.position.set(.12, -1.08, .12)
      shadow.position.x = 2.27
      shadow.scale.set(1.15, .48, 1)
      scene.add(shadow)

      scene.add(new THREE.HemisphereLight('#fffaf2', '#806957', 2.2))
      const key = new THREE.DirectionalLight('#fff8ed', 3.2); key.position.set(3, 5, 4); key.castShadow = true; scene.add(key)
      const rimLight = new THREE.DirectionalLight('#b8c5ce', 1.1); rimLight.position.set(-4, 2, -3); scene.add(rimLight)

      const ribbonGeometry = new THREE.PlaneGeometry(10.5, 2.8, 96, 24)
      const ribbonPositions = ribbonGeometry.attributes.position
      for (let i = 0; i < ribbonPositions.count; i += 1) {
        const x = ribbonPositions.getX(i)
        const y = ribbonPositions.getY(i)
        ribbonPositions.setZ(i, Math.sin(x * 1.15) * .18 + y * .12)
      }
      ribbonGeometry.computeVertexNormals()
      const ribbonMaterial = new THREE.ShaderMaterial({
        transparent: true,
        uniforms: { uTime: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: `
          uniform float uTime; varying vec2 vUv;
          void main(){
            float flow=sin((vUv.x*7.0-vUv.y*2.0)+uTime*.22)*.5+.5;
            vec3 deep=vec3(.36,.15,.04); vec3 caramel=vec3(.72,.40,.16); vec3 glow=vec3(.90,.69,.46);
            vec3 color=mix(deep,caramel,smoothstep(.05,.75,vUv.x+flow*.12));
            color=mix(color,glow,pow(flow,5.0)*.34);
            gl_FragColor=vec4(color,.92);
          }`,
        side: THREE.DoubleSide,
      })
      const ribbon = new THREE.Mesh(ribbonGeometry, ribbonMaterial)
      ribbon.position.set(2.1, -.95, -2.1)
      ribbon.rotation.z = -.12
      ribbon.rotation.x = -.22
      scene.add(ribbon)

      const beanGeometry = new THREE.SphereGeometry(.13, 14, 9)
      beanGeometry.scale(1, .72, .55)
      const beanMaterial = new THREE.MeshStandardMaterial({ color: '#4a2010', roughness: .62, metalness: 0 })
      const beans = new THREE.InstancedMesh(beanGeometry, beanMaterial, 48)
      const dummy = new THREE.Object3D()
      const beanSeeds = []
      for (let i = 0; i < 48; i += 1) {
        const angle = (i / 48) * Math.PI * 2.2
        const position = new THREE.Vector3(
          -5.5 + (i / 47) * 12,
          -1.05 + Math.sin((i / 47) * Math.PI * 2.1) * .62 + (i % 3) * .18,
          -1.1 + (Math.random() - .5) * 2.1
        )
        beanSeeds.push({ position, phase: i * .37 })
      }
      beans.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      beanSeeds.forEach((seed, index) => {
        dummy.position.copy(seed.position)
        dummy.rotation.set(seed.phase * .7, seed.phase, seed.phase)
        dummy.updateMatrix()
        beans.setMatrixAt(index, dummy.matrix)
      })
      beans.instanceMatrix.needsUpdate = true
      scene.add(beans)

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      let steam = null
      const smokeWisps = []
      if (!reducedMotion) {
        const particleCount = window.innerWidth < 800 ? 72 : 140
        const positions = new Float32Array(particleCount * 3)
        const life = new Float32Array(particleCount)
        const seed = new Float32Array(particleCount)
        const size = new Float32Array(particleCount)
        const phase = new Float32Array(particleCount)
        for (let i = 0; i < particleCount; i += 1) {
          life[i] = i / particleCount
          seed[i] = Math.random()
          size[i] = .52 + Math.random() * .58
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
        const steamMaterial = new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uSpeed: { value: .075 },
          },
          transparent: true,
          depthWrite: false,
          depthTest: true,
          blending: THREE.NormalBlending,
          vertexShader: `
            attribute float aLife;
            attribute float aSeed;
            attribute float aSize;
            attribute float aPhase;
            uniform float uTime;
            uniform float uSpeed;
            varying float vLife;
            varying float vSeed;
            void main(){
              vLife = fract(aLife + uTime * uSpeed);
              vSeed = aSeed;
              float life = vLife;
              float curl = sin(life * 6.2 + aPhase) * (.13 + aSeed * .16);
              curl += sin(life * 13.0 + aPhase * 1.7) * (.035 + aSeed * .04);
              vec3 drift = vec3(curl + (aSeed-.5)*.09*life, life*3.15, sin(life*4.0+aPhase)*(.08+aSeed*.12));
              vec4 world = modelMatrix * vec4(drift, 1.0);
              vec4 mv = viewMatrix * world;
              float sizeScale = mix(.72, 1.58, life);
              gl_PointSize = aSize * sizeScale * (260.0 / max(1.0,-mv.z));
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: `
            varying float vLife;
            varying float vSeed;
            void main(){
              vec2 p = gl_PointCoord * 2.0 - 1.0;
              float radius = dot(p,p);
              if(radius > 1.0) discard;
              float feather = 1.0 - smoothstep(.18,1.0,radius);
              float ridges = sin((p.x+p.y)*3.0+vSeed*6.28)*.07+.93;
              float fadeIn = smoothstep(0.0,.10,vLife);
              float fadeOut = 1.0-smoothstep(.58,1.0,vLife);
              float alpha = feather * ridges * fadeIn * fadeOut * (.24+.16*vSeed);
              gl_FragColor = vec4(.98,.96,.90,alpha);
            }
          `,
        })
        steam = new THREE.Points(geometry, steamMaterial)
        steam.position.set(2.15, 2.31, .02)
        scene.add(steam)

        for (let i = 0; i < 5; i += 1) {
          const geometry = new THREE.PlaneGeometry(.72 + i * .05, 2.35, 1, 24)
          const material = new THREE.ShaderMaterial({
            uniforms: {
              uTime: { value: 0 },
              uSeed: { value: i * 1.73 },
              uOffset: { value: (i - 2) * .11 },
            },
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            vertexShader: `
              varying vec2 vUv;
              void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }
            `,
            fragmentShader: `
              uniform float uTime;
              uniform float uSeed;
              uniform float uOffset;
              varying vec2 vUv;
              float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123); }
              float noise(vec2 p){
                vec2 i=floor(p); vec2 f=fract(p);
                f=f*f*(3.0-2.0*f);
                return mix(mix(hash(i),hash(i+vec2(1.,0)),f.x),mix(hash(i+vec2(0.,1)),hash(i+vec2(1.,1)),f.x),f.y);
              }
              void main(){
                vec2 uv=vUv;
                float y=uv.y;
                float curl=sin(y*7.0-uTime*.72+uSeed)*.12;
                curl+=sin(y*13.0+uTime*.38+uSeed*1.7)*.055;
                float x=uv.x-.5+curl+(uOffset*(1.-y*.35));
                float n=noise(vec2(uv.x*5.+uSeed,uTime*.18+y*4.));
                float trail=1.-smoothstep(.10,.48,abs(x));
                float fadeIn=smoothstep(.0,.16,y);
                float fadeOut=1.-smoothstep(.72,1.,y);
                float wisps=(.55+n*.55)*trail*fadeIn*fadeOut;
                if(wisps<.018) discard;
                gl_FragColor=vec4(.98,.97,.92,wisps*.52);
              }
            `,
          })
          const wisp = new THREE.Mesh(geometry, material)
          wisp.position.set(2.15 + (i - 2) * .09, 3.42, .82)
          wisp.rotation.z = (i - 2) * .035
          scene.add(wisp)
          smokeWisps.push(wisp)
        }
      }

      const fitCamera = (width, height) => {
        if (!width || !height) return
        camera.aspect = width / height
        const box = new THREE.Box3().setFromObject(cup)
        box.expandByObject(shadow)
        const sphere = box.getBoundingSphere(new THREE.Sphere())
        const target = new THREE.Vector3(1.05, .42, 0)
        const verticalFov = THREE.MathUtils.degToRad(camera.fov)
        const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect)
        const limitingFov = Math.min(verticalFov, horizontalFov)
        const distance = (sphere.radius / Math.sin(limitingFov / 2)) * 1.42
        camera.position.set(0, target.y + .78, Math.max(distance, 7.2))
        camera.lookAt(target)
        camera.updateProjectionMatrix()
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        renderer.setSize(width, height, false)
      }
      const resizeObserver = new ResizeObserver((entries) => {
        const { width, height } = entries[0].contentRect
        fitCamera(width, height)
      })
      resizeObserver.observe(node)
      fitCamera(node.clientWidth, node.clientHeight)
      let frame
      const animationStart = performance.now()
      const animate = () => {
        frame = requestAnimationFrame(animate)
        const elapsed = (performance.now() - animationStart) / 1000
        if (steam) steam.material.uniforms.uTime.value = elapsed
        smokeWisps.forEach((wisp) => {
          wisp.material.uniforms.uTime.value = elapsed
        })

        beanSeeds.forEach((seed, index) => {
          dummy.position.copy(seed.position)
          dummy.position.x = ((seed.position.x + elapsed * .32 + 7.5) % 15) - 7.5
          dummy.position.y += Math.sin(elapsed * .75 + seed.phase) * .07
          dummy.rotation.set(seed.phase * .7, elapsed * .38 + seed.phase, seed.phase)
          dummy.updateMatrix()
          beans.setMatrixAt(index, dummy.matrix)
        })
        beans.instanceMatrix.needsUpdate = true

        if (reducedMotion) {
          if (steam) steam.material.opacity = 0
        }
        renderer.render(scene, camera)
      }
      if (reducedMotion) {
        renderer.render(scene, camera)
      } else {
        animate()
      }
      return () => {
        cancelAnimationFrame(frame)
        resizeObserver.disconnect()
        scene.traverse((object) => {
          if (object.geometry) object.geometry.dispose()
          if (object.material) {
            const materials = Array.isArray(object.material) ? object.material : [object.material]
            materials.forEach((material) => material.dispose())
          }
        })
        renderer.dispose()
        node.replaceChildren()
      }
    } catch { if (renderer) renderer.dispose(); return undefined }
  }, [])
  return failed
    ? <div className="cup-fallback" aria-label="Static ceramic takeaway coffee cup" />
    : <div className="cup-canvas" ref={holder} aria-label="Static ceramic takeaway coffee cup with rising steam" />
}
export default function CeramicCup() { return <ErrorBoundary fallback={<div className="cup-fallback" />}><Scene /></ErrorBoundary> }
