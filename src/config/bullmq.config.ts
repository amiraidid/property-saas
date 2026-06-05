export default () => ({
    bull: {
        host: process.env.BULLMQ_HOST,
        port: Number(process.env.BULLMQ_PORT)
    }
})