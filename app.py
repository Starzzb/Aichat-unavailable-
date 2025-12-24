import os
import httpx
import json  # 显式导入（修复参数名冲突后需要）
from flask import Flask, request, render_template
from flask_socketio import SocketIO, emit
from dotenv import load_dotenv

load_dotenv()

# 环境变量检查（更新为通用OpenAI兼容配置）
required_env_vars = ["API_KEY", "API_BASE_URL"]
missing_vars = [var for var in required_env_vars if not os.getenv(var)]
if missing_vars:
    raise RuntimeError(f"Missing environment variables: {', '.join(missing_vars)}")

# 可选: MODEL_NAME，默认deepseek-chat以保持兼容
MODEL_NAME = os.getenv("MODEL_NAME")

app = Flask(__name__)
# 生产环境替换*为具体域名
socketio = SocketIO(app, cors_allowed_origins="*", logger=True, engineio_logger=True)

@app.route("/")
def index():
    return render_template("index.html")

# 在@app.route("/")下方添加这个路由
@app.route("/chat")
def chat():
    return render_template("chat.html")

@socketio.on("chat")
def handle_chat(data):  # 修复1: 参数名json -> data
    user_msg = data.get("msg", "").strip()
    system = data.get("system", "你是 AI 助手")
    
    # 输入验证
    if not user_msg:
        emit("delta", {"token": "请输入内容～"}, to=request.sid)
        emit("finish", {}, to=request.sid)
        return
    
    MAX_MSG_LENGTH = 2000
    if len(user_msg) > MAX_MSG_LENGTH:
        emit("delta", {"token": "消息过长，请缩短内容"}, to=request.sid)
        emit("finish", {}, to=request.sid)
        return

    # 更新URL为动态（从环境变量获取API_BASE_URL）
    url = f"{os.getenv('API_BASE_URL')}/chat/completions"
    
    headers = {
        "Authorization": f"Bearer {os.getenv('API_KEY')}",
        "Content-Type": "application/json"
    }

    payload = {
        "model": MODEL_NAME,  # 使用环境变量或默认模型
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user_msg}
        ],
        "max_tokens": 4096,
        "temperature": 1.0,
        "stream": True
    }

    try:
        with httpx.stream("POST", url, headers=headers, json=payload, timeout=90.0) as r:
            r.raise_for_status()
            for line in r.iter_lines():
                if not line.startswith("data:"):
                    continue
                
                chunk_data = line[5:].strip()
                if chunk_data == "[DONE]":
                    break
                
                try:
                    # 安全解析
                    parsed = json.loads(chunk_data)
                    
                    # 处理API错误
                    if "error" in parsed:
                        error_msg = parsed["error"].get("message", "未知错误")
                        emit("delta", {"token": f"服务异常: {error_msg}"}, to=request.sid)
                        break
                    
                    # 提取内容（跳过无content的chunk）
                    delta = parsed["choices"][0]["delta"]
                    if "content" in delta:
                        emit("delta", {"token": delta["content"]}, to=request.sid)
                        
                except (json.JSONDecodeError, KeyError) as e:
                    app.logger.debug(f"Skip invalid chunk: {e}")
                    
    except httpx.HTTPStatusError as e:
        error_detail = e.response.json().get("error", {}).get("message", str(e))
        emit("delta", {"token": f"API错误: {error_detail}"}, to=request.sid)
    except Exception as e:
        emit("delta", {"token": f"服务异常: {str(e)}"}, to=request.sid)

    emit("finish", {}, to=request.sid)  # 确保始终发送结束信号

if __name__ == "__main__":
    socketio.run(app, host="0.0.0.0", port=5000, debug=True)
