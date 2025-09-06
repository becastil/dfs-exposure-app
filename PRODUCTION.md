# Production Deployment Guide

## Overview
This guide covers deploying the DFS Exposure Analysis application in a production environment with proper security, performance, and monitoring configurations.

## Prerequisites

### System Requirements
- Node.js v18 or higher
- npm v8 or higher
- 4GB RAM minimum (8GB recommended)
- 10GB disk space minimum
- SSL certificate (for HTTPS)

### Security Requirements
- Strong passwords for all accounts
- Firewall configured to allow only necessary ports
- Regular security updates applied
- Backup strategy in place

## Environment Setup

### 1. Environment Variables

**Backend (.env):**
```bash
# Copy from template and update values
cp backend/.env.example backend/.env
```

Critical variables to set:
- `NODE_ENV=production`
- `PORT=5000` (or your preferred port)
- `CORS_ORIGIN=https://yourdomain.com`
- `JWT_SECRET=your-strong-jwt-secret`
- `SESSION_SECRET=your-strong-session-secret`

**Frontend (.env):**
```bash
# Copy from template and update values
cp frontend/.env.example frontend/.env
```

Critical variables to set:
- `REACT_APP_API_BASE_URL=https://api.yourdomain.com`
- `GENERATE_SOURCEMAP=false`

### 2. SSL Configuration

For production deployments, always use HTTPS:

1. Obtain SSL certificates (Let's Encrypt, commercial CA, etc.)
2. Configure reverse proxy (nginx, Apache, etc.)
3. Update CORS_ORIGIN to use https://

### 3. Database Configuration

**Backup Strategy:**
```bash
# Create backup script
sqlite3 database/dfs_exposure.db ".backup backup-$(date +%Y%m%d-%H%M%S).db"
```

**Permissions:**
```bash
# Secure database file
chmod 600 database/dfs_exposure.db
chown app-user:app-group database/dfs_exposure.db
```

## Deployment Steps

### 1. Install Dependencies
```bash
# Backend
cd backend
npm ci --only=production

# Frontend
cd ../frontend
npm ci --only=production
```

### 2. Build Frontend
```bash
cd frontend
npm run build
```

### 3. Run Tests
```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd ../frontend
npm run test:coverage
```

### 4. Start Services

**Option A: PowerShell (Windows)**
```powershell
.\start-production.ps1 -BuildFirst
```

**Option B: Manual Start**
```bash
# Backend
cd backend
NODE_ENV=production npm start

# Frontend (serve build files)
cd frontend
npx serve -s build -l 3000
```

### 5. Process Management

For production, use a process manager:

**PM2 (Recommended):**
```bash
npm install -g pm2

# Start backend
cd backend
pm2 start npm --name "dfs-backend" -- start

# Serve frontend
cd ../frontend
pm2 serve build 3000 --name "dfs-frontend"

# Save PM2 configuration
pm2 save
pm2 startup
```

## Security Checklist

### Application Security
- [ ] Environment variables configured
- [ ] Strong JWT/session secrets set
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Input validation active
- [ ] File upload restrictions in place
- [ ] Helmet security headers enabled

### Infrastructure Security
- [ ] Firewall configured (ports 80, 443, SSH only)
- [ ] SSH key-based authentication
- [ ] Regular security updates scheduled
- [ ] SSL certificates valid and auto-renewing
- [ ] Database access restricted
- [ ] Log monitoring in place

## Performance Optimization

### Frontend
- [ ] Build optimized for production
- [ ] Static files served by CDN/reverse proxy
- [ ] Gzip compression enabled
- [ ] Browser caching headers set
- [ ] Bundle size analyzed and optimized

### Backend
- [ ] Database indexes created
- [ ] Connection pooling configured
- [ ] Memory limits set appropriately
- [ ] CPU usage monitored
- [ ] Slow query logging enabled

## Monitoring & Logging

### Application Monitoring
```bash
# PM2 monitoring
pm2 monit

# Memory usage
pm2 show dfs-backend
pm2 show dfs-frontend

# Logs
pm2 logs dfs-backend
pm2 logs dfs-frontend
```

### System Monitoring
- CPU usage
- Memory consumption
- Disk space
- Network traffic
- Database performance
- Response times

### Log Management
```bash
# Configure log rotation
# Add to /etc/logrotate.d/dfs-app
/path/to/logs/*.log {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
    sharedscripts
}
```

## Backup & Recovery

### Database Backup
```bash
#!/bin/bash
# backup-db.sh
DATE=$(date +%Y%m%d-%H%M%S)
sqlite3 database/dfs_exposure.db ".backup backups/dfs_exposure_$DATE.db"
find backups/ -name "*.db" -mtime +30 -delete
```

### Application Backup
```bash
# Backup configuration and data
tar -czf dfs-app-backup-$(date +%Y%m%d).tar.gz \
    backend/.env \
    frontend/.env \
    database/ \
    --exclude=node_modules
```

### Recovery Procedure
1. Stop services
2. Restore database from backup
3. Restore configuration files
4. Restart services
5. Verify functionality

## Scaling Considerations

### Horizontal Scaling
- Load balancer configuration
- Session storage (Redis)
- Database replication
- CDN for static assets

### Vertical Scaling
- Memory allocation tuning
- CPU optimization
- Database performance tuning
- Connection pooling

## Troubleshooting

### Common Issues

**Port Already in Use:**
```bash
# Find process using port
lsof -i :5000
# Kill process
kill -9 <PID>
```

**Database Locked:**
```bash
# Check for database locks
sqlite3 database/dfs_exposure.db "SELECT * FROM sqlite_master;"
```

**Memory Issues:**
```bash
# Check memory usage
free -h
pm2 show dfs-backend
```

### Performance Issues
1. Check database query performance
2. Monitor memory usage
3. Analyze network latency
4. Review error logs
5. Test with smaller datasets

## Maintenance

### Regular Tasks
- [ ] Update dependencies monthly
- [ ] Review security logs weekly
- [ ] Backup verification monthly
- [ ] Performance review quarterly
- [ ] SSL certificate renewal (automated)

### Update Procedure
1. Test updates in staging environment
2. Create backup before updates
3. Schedule maintenance window
4. Apply updates with rollback plan
5. Verify functionality post-update

## Support & Documentation

### Health Checks
- Application: `GET /health`
- Database: Check connection and query performance
- File System: Verify disk space and permissions

### Logs Location
- Application logs: `pm2 logs` or `/var/log/dfs-app/`
- System logs: `/var/log/syslog`
- Web server logs: `/var/log/nginx/` or `/var/log/apache2/`

For additional support or issues, check the troubleshooting section in README.md or create an issue in the project repository.