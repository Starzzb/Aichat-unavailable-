// 角色配置数据
const personas = [
    {
        id: 'default',
        name: 'CCB领域高手',
        description: 'AI笑传',
        systemPath: '/static/prompts/default.txt',
        avatar: '/static/images/avatars/default.png'
    },
    {
    id: 'cat',
    name: '冰雨落',
    description: '守寡猫娘',
    systemPath: '/static/prompts/cat.txt', 
    avatar: '/static/images/avatars/cat.png'
    },
    {
        id: 'creator',
        name: 'hajimi',
        description: '一个作家',
        systemPath: '/static/prompts/creator.txt', 
        avatar: '/static/images/avatars/teacher.png'
    },
    {
    id: 'programmer',  // 唯一标识（英文，不能重复）
    name: '编程专家',  // 
    description: '精通多种编程语言的技术专家',  // 简短描述
    system: '你是资深全栈开发工程师，精通Python、JavaScript等语言。回答技术问题时要专业、详细，并提供可运行的代码示例。',  // 核心预设
    avatar: '/static/images/avatars/programmer.png'  // 头像路径
}
];

// 初始化页面
document.addEventListener('DOMContentLoaded', async () => {
    // 先加载所有 system 提示词
    await loadPersonaSystems(personas);

    // 再渲染界面
    renderPersonas();
    setupNavigation();

    // 启动色块动画
    changeBlobColors();
    setInterval(changeBlobColors, 30000);
    setTimeout(changeBlobColors, 1000);
});
// 异步加载所有角色的 system 提示词
async function loadPersonaSystems(personas) {
    const promises = personas.map(async (persona) => {
        if (persona.systemPath) {
            try {
                const response = await fetch(persona.systemPath);
                if (!response.ok) throw new Error(`Failed to load ${persona.systemPath}`);
                persona.system = await response.text();
            } catch (err) {
                console.error(`加载提示词失败: ${persona.name} (${persona.systemPath})`, err);
                persona.system = "（提示词加载失败）";
            }
        }
    });
    await Promise.all(promises);
}
// 在DOM加载后添加
document.addEventListener('DOMContentLoaded', () => {
    // 动态改变色块颜色
    function changeBlobColors() {
        const blobs = document.querySelectorAll('.color-blob');
        const colors = [
            ['#ff6b6b', '#ee5a24'],
            ['#45aaf2', '#009432'],
            ['#a55eea', '#6c5ce7'],
            ['#fd79a8', '#e84393'],
            ['#f39c12', '#d35400'],
            ['#1abc9c', '#16a085']
        ];
        
        blobs.forEach((blob, index) => {
            const colorPair = colors[Math.floor(Math.random() * colors.length)];
            blob.style.background = `linear-gradient(45deg, ${colorPair[0]}, ${colorPair[1]})`;
        });
    }
    
    // 每30秒改变一次颜色
    setInterval(changeBlobColors, 30000);
    
    // 初始设置
    setTimeout(changeBlobColors, 1000);
});

// 渲染角色列表
function renderPersonas() {
    const personasList = document.querySelector('.personas-list');
    personasList.innerHTML = '';
    
    personas.forEach(persona => {
        const personaItem = document.createElement('div');
        personaItem.className = 'persona-item';
        personaItem.dataset.id = persona.id;
        personaItem.dataset.system = persona.system;
        personaItem.dataset.name = persona.name;
        personaItem.dataset.avatar = persona.avatar;
        
        personaItem.innerHTML = `
            <div class="persona-avatar">
                <img src="${persona.avatar}" alt="${persona.name}">
            </div>
            <div class="persona-info">
                <div class="persona-name">${persona.name}</div>
                <div class="persona-desc">${persona.description}</div>
            </div>
        `;
        
        personasList.appendChild(personaItem);
    });
}

// 设置导航
function setupNavigation() {
    const personasList = document.querySelector('.personas-list');
    
    personasList.addEventListener('click', (e) => {
        const personaItem = e.target.closest('.persona-item');
        if (!personaItem) return;
        
        const personaId = personaItem.dataset.id;
        const persona = personas.find(p => p.id === personaId);
        
        if (persona) {
            // 保存选择的角色信息到sessionStorage，以便聊天页面使用
            sessionStorage.setItem('selectedPersona', JSON.stringify({
                id: persona.id,
                name: persona.name,
                system: persona.system,
                avatar: persona.avatar
            }));
            
            // 跳转到聊天页面
            window.location.href = '/chat';
        }
    });
}