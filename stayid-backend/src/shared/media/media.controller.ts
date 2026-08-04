import { Controller, Get, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { createReadStream } from 'node:fs';
import { Public } from '../../modules/auth/decorators/public.decorator';
import { MediaAccessService } from './media-access.service';

@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaAccessService) {}

  @Public()
  @Get('access')
  async stream(@Query('token') token: string, @Res() res: Response) {
    if (!token?.trim()) {
      res.status(400).json({ success: false, message: 'Missing token' });
      return;
    }
    const { absolutePath, mimeType } = await this.media.resolveForToken(token);
    if (mimeType) res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    createReadStream(absolutePath).pipe(res);
  }
}
