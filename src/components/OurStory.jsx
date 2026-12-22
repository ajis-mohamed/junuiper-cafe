import { motion } from 'framer-motion'
import CafeHeader from './CafeHeader'
import './OurStory.css'

const reveal = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.18 },
  transition: { duration: .75, ease: [.22, 1, .36, 1] },
}

export default function OurStory({ table, tables, setTable, bagCount, onBagOpen, onHome, onExploreMenu, user, onAccount, onSignOut }) {
  return (
    <main className="story-page">
      <CafeHeader table={table} tables={tables} setTable={setTable} bagCount={bagCount} onBagOpen={onBagOpen} onHome={onHome} user={user} onAccount={onAccount} onSignOut={onSignOut} />

      <section className="story-hero">
        <img src="/story/morning-coffee.jpg" alt="A warm morning coffee moment" />
        <div className="story-hero-shade" />
        <motion.div className="story-hero-copy" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: [.22, 1, .36, 1] }}>
          <button className="story-back" type="button" onClick={onHome}>← Back to home</button>
          <p className="story-kicker">OUR STORY · JUNIPER CAFE</p>
          <h1>Every Cup Has<br /><em>A Beautiful Story.</em></h1>
          <p>More than coffee. More than a moment. A little warmth, a little happiness, and a reason to slow down.</p>
        </motion.div>
        <div className="story-scroll" aria-hidden="true"><span /></div>
      </section>

      <section className="story-beginning story-section">
        <motion.div className="story-beginning-photo" {...reveal}>
          <img src="/story/coffee-beans.jpg" alt="Freshly roasted coffee beans in warm sunlight" />
        </motion.div>
        <motion.div className="story-beginning-copy" {...reveal}>
          <p className="story-kicker">THE BEGINNING</p>
          <h2>It Started With a Simple Love for Coffee.</h2>
          <div className="story-quote">
            <p>Every beautiful journey begins with a simple thought.</p>
            <p>For us, it was the love of coffee — its comforting aroma, its rich taste, and the happiness hidden in those little everyday moments.</p>
            <p>We dreamed of creating a coffee experience that feels personal, welcoming and unforgettable.</p>
            <p>A place where mornings feel brighter, conversations last longer, and even the simplest moments become special.</p>
            <p><strong>That dream became Juniper Cafe.</strong></p>
          </div>
        </motion.div>
      </section>

      <section className="story-feeling story-section">
        <motion.div className="story-feeling-copy" {...reveal}>
          <p className="story-kicker">THE FEELING</p>
          <h2>Coffee Is a Feeling.</h2>
          <p>Think about that first sip in the morning.</p>
          <p>The beautiful aroma filling the air. The warmth in your hands. The quiet moment before the world gets busy.</p>
          <p>Coffee has a special way of bringing happiness into ordinary moments.</p>
          <p>At Juniper Cafe, we celebrate those moments.</p>
          <p>Because we believe happiness doesn't always need a big occasion. Sometimes, it comes in a little cup.</p>
        </motion.div>
        <motion.div className="story-gallery" {...reveal}>
          <img className="gallery-tall" src="/story/brewed-coffee.jpg" alt="Freshly brewed coffee close-up" />
          <img src="/story/coffee-pour.jpg" alt="Coffee being poured" />
          <img src="/story/coffee-hands.jpg" alt="Hands holding a warm cup of coffee" />
        </motion.div>
      </section>

      <section className="story-philosophy story-section">
        <motion.div className="story-section-heading" {...reveal}>
          <p className="story-kicker">WHAT WE BELIEVE</p>
          <h2>Made with Passion. Served with Heart.</h2>
        </motion.div>
        <div className="story-cards">
          {[
            ['01', 'The Love of Coffee', 'Every coffee moment deserves care, attention and a little extra love.', '/story/coffee-beans.jpg'],
            ['02', 'The Joy of Togetherness', 'Coffee brings people closer. Every cup creates an opportunity to connect, share and smile.', '/story/coffee-friends.jpg'],
            ['03', 'The Beauty of Everyday Moments', 'We believe the smallest moments can create the happiest memories.', '/story/morning-coffee.jpg'],
          ].map(([number, title, text, image], index) => (
            <motion.article className="story-card" key={title} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .2 }} transition={{ duration: .65, delay: index * .12 }}>
              <img src={image} alt="" />
              <div className="story-card-shade" />
              <span className="story-card-number">{number}</span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="story-experience">
        <motion.img src="/story/cafe-interior.jpg" alt="A warm and welcoming Juniper Cafe atmosphere" {...reveal} />
        <motion.div className="story-experience-copy" {...reveal}>
          <p className="story-kicker">THE JUNIPER EXPERIENCE</p>
          <h2>A Little Escape in Every Cup.</h2>
          <p>Life moves fast. But sometimes, all you need is a moment to pause.</p>
          <p>A peaceful morning, a familiar smile, a beautiful conversation, and a cup of coffee.</p>
          <p>That's the feeling we want to bring to every person who experiences Juniper Cafe.</p>
          <p>Not just a place to enjoy coffee, but a place to enjoy the moment.</p>
        </motion.div>
      </section>

      <section className="story-closing">
        <img src="/story/coffee-friends.jpg" alt="Friends sharing beautiful coffee moments" />
        <div className="story-closing-shade" />
        <motion.div className="story-closing-copy" {...reveal}>
          <h2>Life Happens.<br />Coffee Helps.<br /><em>Make Every Moment Beautiful.</em></h2>
          <p>Thank you for being part of our journey. We look forward to sharing many more beautiful coffee moments with you.</p>
          <button type="button" onClick={onExploreMenu}>Explore Our Coffee <span>→</span></button>
        </motion.div>
      </section>
    </main>
  )
}
