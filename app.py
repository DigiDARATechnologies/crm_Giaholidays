"""CRM System - Flask application."""
import os
from flask import Flask, send_from_directory, redirect, session
from config import config
from utils.db import get_db, close_db

def create_app(config_name=None):
    config_name = config_name or os.environ.get('FLASK_ENV', 'development')
    app = Flask(__name__, static_folder='public', static_url_path='')
    app.config.from_object(config[config_name])

    # Session
    app.secret_key = app.config['SECRET_KEY']

    # DB teardown
    app.teardown_appcontext(close_db)

    # Register blueprints
    from routes.auth import auth_bp
    from routes.dashboard import dashboard_bp
    from routes.queries import queries_bp
    from routes.customers import customers_bp
    from routes.enquiries import enquiries_bp
    from routes.announcements import announcements_bp
    from routes.users import users_bp
    from routes.attendance import attendance_bp
    from routes.leave import leave_bp
    from routes.shifts import shifts_bp
    from routes.branches import branches_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(dashboard_bp, url_prefix='/api/dashboard')
    app.register_blueprint(queries_bp, url_prefix='/api/queries')
    app.register_blueprint(customers_bp, url_prefix='/api/customers')
    app.register_blueprint(enquiries_bp, url_prefix='/api/enquiries')
    app.register_blueprint(announcements_bp, url_prefix='/api/announcements')
    app.register_blueprint(users_bp, url_prefix='/api/users')
    app.register_blueprint(attendance_bp, url_prefix='/api/attendance')
    app.register_blueprint(leave_bp, url_prefix='/api/leave')
    app.register_blueprint(shifts_bp, url_prefix='/api/shifts')
    app.register_blueprint(branches_bp, url_prefix='/api/branches')

    @app.route('/')
    def index():
        if session.get('user_id'):
            return redirect('/dashboard.html')
        return send_from_directory(app.static_folder, 'login.html')

    @app.route('/<path:path>')
    def serve_static(path):
        if path.startswith('api/'):
            from flask import jsonify
            return jsonify(success=False, message='Not found'), 404
        return send_from_directory(app.static_folder, path)

    return app


app = create_app()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
