const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
})

module.exports = withPWA({
  reactStrictMode: true,
})

module.exports = {
  turbopack: {
    root: './lucky-star-jar'
  }
}