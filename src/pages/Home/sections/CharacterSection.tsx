const CharacterSection = () => (
  <section className="character-section">
    <div className="character-container">
      <div className="character-image">
        <img src="/assets/Personaje.jpeg" alt="Mi Personaje" width={385} height={378} loading="lazy" decoding="async" />
      </div>
      <div className="character-content">
        <h2 className="character-title">Mi personaje</h2>
        <p className="character-description">
          Mi avatar reúne lo que hago como AlleRoDi: música, ilustración y programación.
        </p>
      </div>
    </div>
  </section>
);

export default CharacterSection;
