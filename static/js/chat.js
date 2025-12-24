document.addEventListener('DOMContentLoaded', () => {
    // 获取选中的角色
    const selectedPersona = JSON.parse(sessionStorage.getItem('selectedPersona'));
    
    if (!selectedPersona) {
        // 如果没有选择角色，返回首页
        window.location.href = '/';
        return;
    }
    
    // 设置聊天界面标题和头像
    document.getElementById('chat-title').textContent = selectedPersona.name;
    document.getElementById('chat-avatar').src = selectedPersona.avatar;
    
    // 初始化Socket.IO连接
    const socket = io({
        transports: ['websocket', 'polling'],
        upgrade: true
    });
    
    // 添加连接状态日志
    socket.on('connect', () => {
        console.log('✅ Socket.IO 连接成功:', socket.id);
    });
    
    socket.on('connect_error', (err) => {
        console.error('❌ Socket.IO 连接错误:', err.message);
        alert('无法连接到AI服务，请检查网络并刷新页面');
    });
    
    // 消息区域和输入元素
    const chatArea = document.getElementById('chat-area');
    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-btn');
    
    // 👉 修复1：在函数外部声明 isSending 变量
    let isSending = false;
    
    // 👉 修复2：在函数外部声明 thinkingElement 变量
    let thinkingElement = null;
    
    // 返回按钮
    document.querySelector('.back-btn').addEventListener('click', () => {
        window.location.href = '/';
    });
    
    // 发送消息函数
    function sendMessage() {
        // 👉 修复3：检查是否正在发送
        if (isSending) {
            console.log('⏳ 正在发送中，请稍候...');
            return;
        }
        
        const message = messageInput.value.trim();
        if (!message) return;
        
        // 👉 修复4：设置发送状态
        isSending = true;
        
        // 添加用户消息到界面
        addMessage(message, 'user');
        messageInput.value = '';
        
        // 👉 修复5：显示AI思考状态
        showThinking();
        
        // 发送消息到后端
        socket.emit('chat', {
            msg: message,
            system: selectedPersona.system
        });
        
        // 👉 修复6：设置防抖（避免快速重复点击）
        setTimeout(() => {
            isSending = false;
        }, 1000);
    }
    
    // 添加消息到聊天区域
    function addMessage(content, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        messageDiv.innerHTML = `
            <div class="message-content">${content}</div>
        `;
        
        chatArea.appendChild(messageDiv);
        chatArea.scrollTop = chatArea.scrollHeight;
    }
    
    // 👉 修复7：添加思考状态显示函数
    function showThinking() {
        if (thinkingElement) {
            thinkingElement.remove();
        }
        
        thinkingElement = document.createElement('div');
        thinkingElement.className = 'message system-message thinking';
        thinkingElement.innerHTML = `
            <div class="message-content">
                <span class="thinking-dots">
                    <span class="dot"></span>
                    <span class="dot"></span>
                    <span class="dot"></span>
                </span>
                AI思考中...
            </div>
        `;
        
        chatArea.appendChild(thinkingElement);
        chatArea.scrollTop = chatArea.scrollHeight;
    }
    
    // 👉 修复8：添加思考状态隐藏函数
    function hideThinking() {
        if (thinkingElement) {
            thinkingElement.remove();
            thinkingElement = null;
        }
    }
    
    // 处理发送按钮点击
    sendButton.addEventListener('click', sendMessage);
    
    // 处理回车键发送
    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    // 接收AI回复流
    socket.on('delta', (data) => {
        // 👉 修复9：首次收到响应时隐藏思考状态
        if (thinkingElement) {
            hideThinking();
        }
        
        if (!window.currentResponse) {
            window.currentResponse = '';
            // 创建新的AI消息元素
            const messageDiv = document.createElement('div');
            messageDiv.className = 'message ai-message';
            messageDiv.innerHTML = '<div class="message-content"></div>';
            chatArea.appendChild(messageDiv);
            window.currentMessageElement = messageDiv;
        }
        
        window.currentResponse += data.token;
        window.currentMessageElement.querySelector('.message-content').textContent = window.currentResponse;
        chatArea.scrollTop = chatArea.scrollHeight;
    });
    
    // 处理回复完成
    socket.on('finish', () => {
        window.currentResponse = '';
        window.currentMessageElement = null;
        // 👉 修复10：重置发送状态
        isSending = false;
    });
});