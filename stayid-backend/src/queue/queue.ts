import amqp, { Channel } from 'amqplib';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const QUEUES = {
  NOTIFICATIONS: 'stayid.notifications',
  AUDIT: 'stayid.audit',
  REPUTATION: 'stayid.reputation',
  DLQ: 'stayid.dead-letter',
} as const;

@Injectable()
export class RabbitMqService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqService.name);
  private connection?: Awaited<ReturnType<typeof amqp.connect>>;
  private channel?: Channel;
  enabled = false;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const url = this.config.get<string>('RABBITMQ_URL');
    if (!url) {
      this.logger.warn('RABBITMQ_URL not set — queue features disabled');
      return;
    }
    try {
      this.connection = await amqp.connect(url);
      this.channel = await this.connection.createChannel();
      for (const q of Object.values(QUEUES)) {
        await this.channel.assertQueue(q, { durable: true });
      }
      this.enabled = true;
      this.logger.log('RabbitMQ connected');
    } catch (err) {
      this.logger.warn(`RabbitMQ unavailable: ${(err as Error).message}`);
    }
  }

  async publish(queue: string, payload: unknown) {
    if (!this.enabled || !this.channel) return false;
    this.channel.sendToQueue(queue, Buffer.from(JSON.stringify(payload)), { persistent: true });
    return true;
  }

  async onModuleDestroy() {
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
  }
}
