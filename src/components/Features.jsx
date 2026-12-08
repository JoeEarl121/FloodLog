const features = [
  { icon: 'bi-pencil-square', title: 'Flood Reporting', text: 'Report flooding incidents in the community.' },
  { icon: 'bi-activity', title: 'Flood Monitoring', text: 'Access available flood updates and information.' },
  { icon: 'bi-geo-alt', title: 'Location Awareness', text: 'Identify areas affected by flooding.' },
  { icon: 'bi-shield-check', title: 'Safety Information', text: 'Access useful flood preparedness reminders.' },
];

function Features() {
  return (
    <section id="features" className="section-pad section-light">
      <div className="container">
        <h2 className="section-title text-center mb-5">Features</h2>

        <div className="row g-4">
          {features.map((f) => (
            <div className="col-sm-6 col-lg-3" key={f.title}>
              <div className="card feature-card h-100 text-center p-3">
                <div className="card-body">
                  <div className="icon-circle">
                    <i className={`bi ${f.icon}`}></i>
                  </div>

                  <h5 className="card-title">{f.title}</h5>
                  <p className="card-text text-muted">{f.text}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Features;