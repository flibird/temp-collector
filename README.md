# Temp Collector 服务说明

## 基本信息
- **端口**: 3001
- **目录**: /root/temp-collector
- **功能**: 远程客户端数据采集与显示

## 技术架构
- **后端**: Node.js + Express + Socket.io
- **数据存储**: JSON 文件 (data.json)
- **客户端**: Python

## 启动命令
```bash
cd /root/temp-collector
node index.js
```

## 访问地址
```
http://47.114.115.78:3001
```

## 登录账号
- 用户名: admin
- 密码: temp2024

## 客户端使用

### 安装依赖
```bash
pip install requests
```

### 运行客户端
```bash
python sender.py
```

### 客户端配置
修改 `sender.py` 中的 SERVER_URL 为服务器地址:
```python
SERVER_URL = "47.114.115.78:3001"
```

## 断点续传机制
1. 客户端发送失败时，数据存入本地 `queue.json`
2. 失败后每10秒自动重试上传
3. 服务端收到数据后先存入队列，定时处理到正式数据

## 文件结构
```
temp-collector/
├── index.js          # 服务端主程序
├── sender.py         # Python客户端程序
├── public/
│   ├── index.html    # 实时显示页面
│   ├── history.html  # 历史查询页面
│   └── login.html    # 登录页面
├── data.json         # 温度数据存储
├── queue.json        # 待处理队列
└── package.json      # 依赖配置
```

## 数据流向
```
远程客户端 → HTTP上传 → 服务端队列 → 定时处理 → 前端显示
```

## API 接口
| 接口 | 方法 | 说明 |
|------|------|------|
| /api/login | POST | 登录 |
| /api/upload | POST | 上传温度数据 |
| /api/temps | GET | 获取温度列表 |
| /api/queue/process | POST | 处理队列数据 |