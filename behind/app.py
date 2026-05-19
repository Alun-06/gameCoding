"""
幻想学院 · 后端服务
Flask + JSON 文件存储（便于后续迁移数据库）
"""
from flask import Flask
from flask_cors import CORS

app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = 'fantasy-academy-secret-2025'

# 注册蓝图
from routes.auth import auth_bp
from routes.user import user_bp
from routes.boss import boss_bp
from routes.leaderboard import leaderboard_bp
from routes.shop import shop_bp

app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(user_bp, url_prefix='/api/user')
app.register_blueprint(boss_bp, url_prefix='/api/boss')
app.register_blueprint(leaderboard_bp, url_prefix='/api/leaderboard')
app.register_blueprint(shop_bp, url_prefix='/api/shop')

@app.route('/api/health')
def health():
    return {'status': 'ok', 'version': '1.0.0'}

if __name__ == '__main__':
    app.run(debug=True, port=5000)
    print('✨ 幻想学院后端已启动: http://localhost:5000')
