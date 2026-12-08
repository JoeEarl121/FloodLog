const highlights = [
  { icon: 'bi-bell', title: 'Stay informed', text: 'Keep up with flooding situations in your area.' },
  { icon: 'bi-info-circle', title: 'Access information', text: 'Find flood-related updates in one place.' },
  { icon: 'bi-megaphone', title: 'Report incidents', text: 'Tell your community when flooding happens near you.' },
];

function About() {
  return (
    <section id="about" className="section-pad">
      <div className="container">
        <div className="text-center mx-auto mb-5 narrow">
          <h2 className="section-title">About FloodLog</h2>
          <p className="text-muted">
            FloodLog is a web platform that brings flood monitoring and community
            reporting together, so people can see what is happening and help others
            stay safe.
          </p>
        </div>

        <div className="row g-4">
          {highlights.map((item) => (
            <div className="col-md-4 text-center" key={item.title}>
              <div className="icon-circle">
                <i className={`bi ${item.icon}`}></i>
              </div>

              <h5>{item.title}</h5>
              <p className="text-muted mb-0">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default About;