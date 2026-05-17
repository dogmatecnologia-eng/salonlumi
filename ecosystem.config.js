module.exports = {
  apps: [{
    name: 'salon-manager',
    script: 'app.js',
    env_production: { NODE_ENV: 'production' },
    env_development: { NODE_ENV: 'development', PORT: 3000 },
    watch: false,
    max_memory_restart: '256M',
    instances: 1,
    exec_mode: 'fork',
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    merge_logs: true,
    log_date_format: 'YYYY-MM-DD HH:mm:ss'
  }]
};
