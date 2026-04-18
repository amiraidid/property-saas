export default () => ({
  app: {
    port: parseInt(process.env.PORT ?? '3000', 10),
    env: process.env.NOD_ENV,
    apiPrefix: process.env.API_PREFIX,
  },
});
