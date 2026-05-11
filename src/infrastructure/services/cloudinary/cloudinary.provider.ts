import { ConfigService } from '@nestjs/config';
import { v2 as Cloudinary } from 'cloudinary';

export const cloudinaryProvider = {
    provide: 'CLOUDINARY',
    useFactory: (configService: ConfigService) => {
        Cloudinary.config({
            cloud_name: configService.get<string>('cloudinary.name'),
            api_key: configService.get<string>('cloudinary.key'),
            api_secret: configService.get<string>('cloudinary.secret'),
            secure: true,
            shorten: true,
        });

        return Cloudinary;
    },
    inject: [ConfigService],
};