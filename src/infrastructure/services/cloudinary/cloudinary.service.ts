import { Inject, Injectable } from "@nestjs/common";
import { UploadApiErrorResponse, UploadApiResponse } from "cloudinary";
import * as streamifier from 'streamifier'

@Injectable()
export class CloudinaryService {
    constructor(@Inject('CLOUDINARY') private readonly cloudinary: any) { }

    async uploadFile(file: Express.Multer.File): Promise<UploadApiResponse> {
        return new Promise((resolve, reject) => {
            const uploadStream = this.cloudinary.uploader.upload_stream({
                folder: 'Documents',
                format: 'pdf',
                resource_type: "auto",
            },
                (error: UploadApiErrorResponse, result: UploadApiResponse) => {
                    if (error) reject(error);
                    resolve(result);
                }
            )

            streamifier.createReadStream(file.buffer).pipe(uploadStream);
        });
    }

    async uploadBuffer(file: Buffer, fileName: string): Promise<UploadApiResponse> {
        return new Promise((resolve, reject) => {
            const uploadStream = this.cloudinary.uploader.upload_stream({
                folder: 'Documents',
                format: 'pdf',
                resource_type: "auto",
                public_id: fileName,
            },
                (error: UploadApiErrorResponse, result: UploadApiResponse) => {
                    if (error) reject(error);
                    resolve(result);
                }
            );

            streamifier.createReadStream(file).pipe(uploadStream);
        })
    }

    async deleteFile(publicId: string): Promise<any> {
        return await this.cloudinary.uploader.destroy(publicId);
    }
}