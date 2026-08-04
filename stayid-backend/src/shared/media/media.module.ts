import { Global, Module } from '@nestjs/common';
import { MediaAccessService } from './media-access.service';
import { MediaController } from './media.controller';
import { MediaTokenService } from './media-token.service';

@Global()
@Module({
  controllers: [MediaController],
  providers: [MediaTokenService, MediaAccessService],
  exports: [MediaAccessService],
})
export class MediaModule {}
