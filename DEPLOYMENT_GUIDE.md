# DEPLOYMENT GUIDE
## MAGIZH SHOPPING – MG MEMBERSHIP & LEVEL TRACKING SYSTEM

This guide explains how to deploy the application on any Linux VPS, Cloud VM, or containerized hosting platform.

---

### OPTION 1: DEPLOYMENT ON LINUX VPS (PM2 + NGINX)

#### Step 1: Server Prerequisites
Ensure Node.js 18+ or 20+ and PM2 are installed on your server:
```bash
sudo apt update
sudo apt install -y curl git nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

#### Step 2: Clone or Copy Project Files
```bash
git clone https://github.com/YOUR_GITHUB_USERNAME/magizh-shopping-mg-system.git /var/www/magizh-mg
cd /var/www/magizh-mg
```

#### Step 3: Install Dependencies & Build
```bash
npm install
npm run seed
npm run build
```

#### Step 4: Configure Environment Variables
Copy `.env.example` to `.env` and set your production values:
```bash
cp .env.example .env
nano .env
```
Ensure `PORT=3001` or your desired port.

#### Step 5: Start with PM2
```bash
pm2 start server/server.js --name "magizh-mg-app"
pm2 save
pm2 startup
```

#### Step 6: Configure Nginx as Reverse Proxy
Create `/etc/nginx/sites-available/magizh-mg`:
```nginx
server {
    server_name your-domain.com www.your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable site and restart Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/magizh-mg /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

Install free SSL certificate:
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

---

### OPTION 2: ONE-CLICK DEPLOYMENT ON RENDER / RAILWAY

1. Connect your new GitHub repository to [Render](https://render.com) or [Railway](https://railway.app).
2. Set **Build Command:**
   ```bash
   npm install && npm run seed && npm run build
   ```
3. Set **Start Command:**
   ```bash
   npm start
   ```
4. Configure Environment Variables in the web dashboard:
   - `PORT`: `3001` (or provided by host)
   - `ADMIN_USERNAME`: `admin`
   - `ADMIN_PASSWORD`: `<your-secure-password>`
5. Click **Deploy**.

---

### IMPORTANT DEPLOYMENT URLs

Once deployed to your domain (e.g. `https://your-domain.com`):
- **User Portal:** `https://your-domain.com/user`
- **Admin Management Console:** `https://your-domain.com/admin`
- **Personal Referral Link:** `https://your-domain.com/join/MG00001`
- **API Health Check:** `https://your-domain.com/api/health`
