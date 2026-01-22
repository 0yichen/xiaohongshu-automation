# 🍠 小红书自动化系统 - GitHub 上传指南

## 方法一：使用上传脚本（推荐）

### 步骤 1: 下载项目到本地
首先，你需要将云端的项目下载到本地。有以下方法：

**方法 A: 如果你能访问云端**
1. 联系管理员获取项目文件的下载链接
2. 下载后解压到本地文件夹

**方法 B: 让管理员上传到 GitHub（推荐）**
请管理员直接将 `xiaohongshu-automation` 文件夹上传到 GitHub

### 步骤 2: 安装 Git
- **Windows**: 下载并安装 https://git-scm.com/download/win
- **Mac**: 运行 `brew install git`（需要安装 Homebrew）
- **Linux**: 运行 `sudo apt install git`

### 步骤 3: 运行上传脚本
```bash
# 1. 打开终端（Windows: PowerShell 或 CMD，Mac/Linux: 终端）
# 2. 进入项目目录
cd xiaohongshu-automation

# 3. 给脚本执行权限（Mac/Linux）
chmod +x upload-to-github.sh

# 4. 运行脚本
# Windows:
./upload-to-github.sh

# Mac/Linux:
bash upload-to-github.sh
```

### 步骤 4: 按照脚本提示操作
脚本会自动：
1. 初始化 Git 仓库
2. 配置用户名和邮箱
3. 提示你创建 GitHub 仓库
4. 上传代码

---

## 方法二：手动上传（详细图文教程）

### 第 1 步：注册/登录 GitHub
1. 打开 https://github.com
2. 注册账号或登录

### 第 2 步：创建新仓库
1. 点击右上角 "+" -> "New repository"
2. 填写信息：
   - **Repository name**: `xiaohongshu-automation`
   - **Description**: 小红书自动化运营系统 - AI文案生成与发布工具
   - **Public/Private**: 选择 **Public**（推荐）
   - **勾选**: 不要勾选 "Add a README file"
3. 点击 "Create repository"

### 第 3 步：下载并安装 Git
- Windows: https://git-scm.com/download/win
- 安装时全部选择默认选项即可

### 第 4 步：上传文件
**Windows PowerShell:**
```powershell
# 1. 打开 PowerShell
# 2. 进入项目目录
cd D:\你的路径\xiaohongshu-automation

# 2. 初始化仓库
git init

# 3. 配置（替换为你的信息）
git config user.name "你的GitHub用户名"
git config user.email "你的邮箱"

# 4. 添加所有文件
git add .

# 5. 提交
git commit -m "小红书自动化系统初始版本"

# 6. 关联远程仓库（替换为你的仓库地址）
git remote add origin https://github.com/你的用户名/xiaohongshu-automation.git

# 7. 上传
git push -u origin main
```

**Mac 终端:**
```bash
# 1. 打开终端
# 2. 进入项目目录
cd ~/Documents/xiaohongshu-automation

# 2. 初始化仓库
git init

# 3. 配置
git config user.name "你的GitHub用户名"
git config user.email "你的邮箱"

# 4. 添加所有文件
git add .

# 5. 提交
git commit -m "小红书自动化系统初始版本"

# 6. 关联远程仓库（替换为你的仓库地址）
git remote add origin https://github.com/你的用户名/xiaohongshu-automation.git

# 7. 上传
git push -u origin main
```

### 第 5 步：输入认证信息
1. **Username**: 你的 GitHub 用户名
2. **Password**: 这里不能使用 GitHub 密码！
   - 需要使用 **Personal Access Token**
   - 打开 https://github.com/settings/tokens
   - 点击 "Generate new token (classic)"
   - **Note**: 填写 "xiaohongshu"
   - **Expiration**: 选择 "No expiration"（永不过期）
   - **勾选**: 勾选 `repo` 权限
   - 点击 "Generate token"
   - **复制**生成的 token（格式：ghp_xxxxxxxxxxxx）
   - **使用这个 token 作为密码**

### 第 6 步：完成！
看到 "Everything up-to-date" 表示上传成功！

---

## 下载项目到本地

上传成功后，你可以在任何电脑上下载：

### 方法 1: 直接下载 ZIP
1. 打开你的 GitHub 仓库页面
2. 点击绿色的 "Code" 按钮
3. 选择 "Download ZIP"

### 方法 2: 使用 Git 克隆
```bash
git clone https://github.com/你的用户名/xiaohongshu-automation.git
```

---

## 安装和使用

### Windows:
1. 双击 `install.bat` 安装依赖
2. 双击 `start.bat` 启动系统
3. 打开浏览器访问 http://localhost:5173

### Mac/Linux:
```bash
# 1. 安装依赖
bash install.sh

# 2. 启动系统
bash start.sh

# 3. 打开浏览器访问 http://localhost:5173
```

---

## 常见问题

### Q: Git push 时要求输入密码？
A: GitHub 不再支持密码认证，需要使用 Personal Access Token。生成方法见上方"第 5 步"。

### Q: 上传失败怎么办？
A: 检查以下几点：
1. 仓库地址是否正确
2. Token 是否有 repo 权限
3. 网络是否正常

### Q: 可以让管理员直接上传吗？
A: 可以！请管理员将整个 `xiaohongshu-automation` 文件夹上传到 GitHub，然后给你仓库链接即可。

---

## 技术支持
如果遇到问题，请联系技术支持或查看项目 README。
