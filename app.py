import os
from flask import Flask, render_template, request, jsonify, redirect, url_for, flash
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, login_required, logout_user, current_user
from werkzeug.security import generate_password_hash, check_password_hash
import json

app = Flask(__name__)
app.config['SECRET_KEY'] = 'cozy-secret-key-123'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///cozy_mapper.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

# Models
class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(120), nullable=False)
    visits = db.relationship('Visit', backref='user', lazy=True)

class Visit(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    country_id = db.Column(db.String(10), nullable=False) # ISO code
    continent = db.Column(db.String(50), nullable=True)
    color = db.Column(db.String(20), nullable=False) # Hex or pastel name

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# Routes
@app.route('/')
def index():
    if current_user.is_authenticated:
        return render_template('index.html')
    return redirect(url_for('login'))

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        user = User.query.filter_by(username=username).first()
        if user and check_password_hash(user.password, password):
            login_user(user)
            return redirect(url_for('index'))
        flash('Invalid username or password')
    return render_template('login.html')

@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        if User.query.filter_by(username=username).first():
            flash('Username already exists')
        else:
            new_user = User(username=username, password=generate_password_hash(password))
            db.session.add(new_user)
            db.session.commit()
            login_user(new_user)
            return redirect(url_for('index'))
    return render_template('signup.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('login'))

# API
@app.route('/api/visits', methods=['GET'])
@login_required
def get_visits():
    visits = Visit.query.filter_by(user_id=current_user.id).all()
    return jsonify([{'country_id': v.country_id, 'color': v.color, 'continent': v.continent} for v in visits])

@app.route('/api/visit', methods=['POST'])
@login_required
def toggle_visit():
    data = request.json
    country_id = data.get('country_id')
    continent = data.get('continent')
    color = data.get('color', '#FFB7B2')  # Default pastel pink

    existing_visit = Visit.query.filter_by(user_id=current_user.id, country_id=country_id).first()
    if existing_visit:
        if existing_visit.color == color:
            # Same color? Toggle off.
            db.session.delete(existing_visit)
            status = 'removed'
        else:
            # Different color? Just update the color.
            existing_visit.color = color
            status = 'updated'
    else:
        new_visit = Visit(user_id=current_user.id, country_id=country_id, color=color, continent=continent)
        db.session.add(new_visit)
        status = 'added'

    db.session.commit()
    return jsonify({'status': status, 'country_id': country_id, 'color': color if status != 'removed' else None})

@app.route('/api/visits/bulk-color', methods=['POST'])
@login_required
def bulk_color_update():
    data = request.json
    new_color = data.get('color')
    if not new_color:
        return jsonify({'error': 'no color provided'}), 400
    
    # Update all visits for this user to the new color
    visits = Visit.query.filter_by(user_id=current_user.id).all()
    for visit in visits:
        visit.color = new_color
    
    db.session.commit()
    return jsonify({'status': 'updated', 'count': len(visits)})

@app.route('/api/stats', methods=['GET'])
@login_required
def get_stats():
    visits = Visit.query.filter_by(user_id=current_user.id).all()
    # Simple stats for now
    return jsonify({
        'total_countries': len(visits),
        'visited_ids': [v.country_id for v in visits]
    })

with app.app_context():
    db.create_all()

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0')
