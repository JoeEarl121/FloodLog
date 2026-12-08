function Footer() {
  return (
    <footer id="contact" className="fl-footer pt-5 pb-3">
      <div className="container">
        <div className="row g-4">
          <div className="col-md-8">
            <h5 className="d-flex align-items-center gap-2">
              <i className="bi bi-droplet-half"></i> FloodLog
            </h5>
            <p className="small mb-0 narrow-sm">
              A flood monitoring and reporting platform that helps communities stay
              informed and prepared.
            </p>
          </div>
          <div className="col-md-4">
            <h6>Quick links</h6>
            <ul className="list-unstyled small mb-0">
              <li><a href="#home">Home</a></li>
              <li><a href="#about">About</a></li>
              <li><a href="#features">Features</a></li>
            </ul>
          </div>
        </div>
        <hr className="border-light opacity-25 mt-4" />
        <p className="text-center small mb-0">
          &copy; {new Date().getFullYear()} FloodLog. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default Footer;