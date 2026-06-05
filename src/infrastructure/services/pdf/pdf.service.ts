import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import fs from "fs";
import path from "path";
import * as ejs from 'ejs'
import { Cluster } from "puppeteer-cluster";

@Injectable()
export class PdfService implements OnModuleInit, OnModuleDestroy {
    private cluster: Cluster;

    async onModuleInit() {
        this.cluster = await Cluster.launch({
            concurrency: Cluster.CONCURRENCY_CONTEXT,
            maxConcurrency: 2,
            puppeteerOptions: {
                headless: true,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                ]
            },
            // monitor: true,
        });

        this.cluster.task(async ({ page, data: { html } }) => {
            await page.setContent(html, { waitUntil: 'networkidle0' });
            return await page.pdf({ format: 'A4', printBackground: false, preferCSSPageSize: true })
        })
    }


    async generatePdf(data: any, pageName: string): Promise<Buffer> {
        const distTemplatePath = path.join(__dirname, `./templates/${pageName}`);
        const srcTemplatePath = path.resolve(process.cwd(), `src/infrastructure/services/pdf/templates/${pageName}`);
        const templatePath = fs.existsSync(distTemplatePath) ? distTemplatePath : srcTemplatePath;
        const html = await ejs.renderFile(templatePath, data)
        // const start = performance.now();
        const pdfBuffer = await this.cluster.execute({ html });
        // const end = performance.now();

        // console.log(`Execution time: ${end - start} milliseconds`);
        return pdfBuffer;
    }



    async onModuleDestroy() {
        await this.cluster.idle();
        await this.cluster.close();
    }

}