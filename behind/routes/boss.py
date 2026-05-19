"""Boss挑战路由"""
from flask import Blueprint, request, jsonify
from services.data_service import find_one, update

boss_bp = Blueprint('boss', __name__)

BOSSES = [
    {"id":0,"tier":1,"name":"变量精灵","icon":"🧚","hp":800,"atk":60,"def":10,"skill":"类型混淆","skill_desc":"偷偷修改你的变量类型"},
    {"id":1,"tier":1,"name":"数据类型史莱姆","icon":"🟢","hp":1000,"atk":70,"def":15,"skill":"溢出攻击","skill_desc":"用超出范围的数据让程序崩溃"},
    {"id":2,"tier":1,"name":"运算符小鬼","icon":"👺","hp":900,"atk":80,"def":12,"skill":"优先级陷阱","skill_desc":"混乱运算符优先级"},
    {"id":3,"tier":2,"name":"条件分支妖","icon":"🌿","hp":1400,"atk":100,"def":20,"skill":"if-else迷宫","skill_desc":"无限条件判断循环"},
    {"id":4,"tier":2,"name":"循环之蛇","icon":"🐍","hp":1600,"atk":110,"def":18,"skill":"死循环缠绕","skill_desc":"while(true)永无止境"},
    {"id":5,"tier":2,"name":"开关选择兽","icon":"🐗","hp":1500,"atk":95,"def":22,"skill":"case穿透","skill_desc":"漏掉break贯穿执行"},
    {"id":6,"tier":3,"name":"数组石像鬼","icon":"🗿","hp":2200,"atk":140,"def":30,"skill":"索引越界","skill_desc":"ArrayIndexOutOfBounds"},
    {"id":7,"tier":3,"name":"字符串幽灵","icon":"👻","hp":2000,"atk":130,"def":25,"skill":"编码诅咒","skill_desc":"乱码让字符串不可读"},
    {"id":8,"tier":3,"name":"进制转换怪","icon":"👾","hp":2100,"atk":135,"def":28,"skill":"进制迷雾","skill_desc":"二进制/八进制/十六进制混乱"},
    {"id":9,"tier":4,"name":"函数石魔","icon":"🗿","hp":2800,"atk":170,"def":38,"skill":"栈溢出","skill_desc":"无限递归让调用栈崩溃"},
    {"id":10,"tier":4,"name":"参数传递妖","icon":"🌀","hp":2600,"atk":160,"def":35,"skill":"引用陷阱","skill_desc":"混淆值传递与引用传递"},
    {"id":11,"tier":4,"name":"递归九头蛇","icon":"🐲","hp":3000,"atk":180,"def":40,"skill":"无限递归","skill_desc":"每击败一头长出两个新头"},
    {"id":12,"tier":5,"name":"封装之壳","icon":"🐚","hp":3600,"atk":210,"def":50,"skill":"访问限制","skill_desc":"private封锁所有访问路径"},
    {"id":13,"tier":5,"name":"继承树精","icon":"🌳","hp":3800,"atk":220,"def":48,"skill":"钻石问题","skill_desc":"多重继承的歧义"},
    {"id":14,"tier":5,"name":"多态变形怪","icon":"🦎","hp":3500,"atk":200,"def":45,"skill":"类型转换","skill_desc":"不停变换形态"},
    {"id":15,"tier":6,"name":"链表蛇妖","icon":"🐍","hp":4500,"atk":260,"def":60,"skill":"指针断裂","skill_desc":"斩断next指针"},
    {"id":16,"tier":6,"name":"栈塔守护者","icon":"🗼","hp":4200,"atk":240,"def":65,"skill":"下溢冲击","skill_desc":"对空栈pop引发异常"},
    {"id":17,"tier":6,"name":"队列水妖","icon":"🌊","hp":4300,"atk":250,"def":58,"skill":"队满阻塞","skill_desc":"队列满溢无处安放"},
    {"id":18,"tier":6,"name":"二叉树精","icon":"🌲","hp":4800,"atk":270,"def":55,"skill":"不平衡诅咒","skill_desc":"二叉搜索树退化成直线"},
    {"id":19,"tier":7,"name":"排序凤凰","icon":"🦅","hp":5500,"atk":310,"def":70,"skill":"O(n²)之焰","skill_desc":"最坏时间复杂度灼烧"},
    {"id":20,"tier":7,"name":"搜索猎犬","icon":"🐺","hp":5200,"atk":300,"def":75,"skill":"边界迷雾","skill_desc":"二分搜索边界陷阱"},
    {"id":21,"tier":7,"name":"哈希迷雾兽","icon":"🌫️","hp":5400,"atk":320,"def":68,"skill":"碰撞风暴","skill_desc":"哈希碰撞退化成O(n)"},
    {"id":22,"tier":8,"name":"异常捕获蛛","icon":"🕷️","hp":6500,"atk":370,"def":85,"skill":"异常吞噬","skill_desc":"catch吞掉所有异常"},
    {"id":23,"tier":8,"name":"线程分身魔","icon":"👥","hp":6800,"atk":390,"def":80,"skill":"竞态条件","skill_desc":"数据竞争结果不可预测"},
    {"id":24,"tier":8,"name":"IO流海怪","icon":"🐙","hp":6200,"atk":360,"def":90,"skill":"资源泄漏","skill_desc":"忘记close耗尽资源"},
    {"id":25,"tier":8,"name":"泛型熔炉兽","icon":"🔥","hp":6400,"atk":380,"def":82,"skill":"类型擦除","skill_desc":"运行时丧失类型安全"},
    {"id":26,"tier":9,"name":"集合框架龙","icon":"🐉","hp":8000,"atk":450,"def":100,"skill":"版本冲突","skill_desc":"依赖冲突无法构建"},
    {"id":27,"tier":9,"name":"数据库九头蛇","icon":"🐍","hp":8500,"atk":470,"def":105,"skill":"SQL注入","skill_desc":"恶意SQL渗透防线"},
    {"id":28,"tier":9,"name":"网络协议鹰","icon":"🦅","hp":7800,"atk":440,"def":95,"skill":"超时风暴","skill_desc":"网络超时石沉大海"},
    {"id":29,"tier":10,"name":"并发魔王","icon":"👹","hp":10000,"atk":550,"def":120,"skill":"死锁诅咒","skill_desc":"线程互相等待的死锁"},
    {"id":30,"tier":10,"name":"反射镜魔","icon":"🪞","hp":9500,"atk":520,"def":115,"skill":"封装破坏","skill_desc":"反射暴力破解私有成员"},
    {"id":31,"tier":10,"name":"设计模式古龙","icon":"🐲","hp":12000,"atk":600,"def":130,"skill":"模式混乱","skill_desc":"23种设计模式错误混搭"},
]

@boss_bp.route('/list', methods=['GET'])
def get_bosses():
    return jsonify({'bosses': BOSSES})

@boss_bp.route('/defeat', methods=['POST'])
def defeat_boss():
    """记录击败Boss"""
    data = request.json
    uid = data.get('user_id')
    boss_id = data.get('boss_id')
    user = find_one('users', 'id', uid)
    if not user:
        return jsonify({'error': '用户不存在'}), 404
    # 奖励计算
    boss = next((b for b in BOSSES if b['id'] == boss_id), None)
    if not boss:
        return jsonify({'error': 'Boss不存在'}), 404
    exp = boss['tier'] * 100
    coins = boss['tier'] * 40
    gems = 1 if boss['tier'] < 5 else 2
    # 更新用户
    defeated = user.get('boss_defeated', [])
    if boss_id not in defeated:
        defeated.append(boss_id)
    updates = {
        'boss_defeated': defeated,
        'exp': user.get('exp', 0) + exp,
        'coins': user.get('coins', 0) + coins,
        'gems': user.get('gems', 0) + gems,
    }
    update('users', 'id', uid, updates)
    return jsonify({
        'message': f'击败了{boss["name"]}！',
        'reward': {'exp': exp, 'coins': coins, 'gems': gems},
        'user': find_one('users', 'id', uid)
    })
