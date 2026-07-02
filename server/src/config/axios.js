const axios = require('axios');

const axiosInstance = axios.create({
  headers: {
    accept: '*/*',
    'accept-encoding': 'gzip, deflate',
    'content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
    origin: 'https://kodebayar.web.id',
    'user-agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
    'x-requested-with': 'XMLHttpRequest'
  },
  responseType: 'arraybuffer'
});

module.exports = axiosInstance;