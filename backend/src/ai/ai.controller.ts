import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { ParseTransactionDto } from './dto/parse-transaction.dto.js';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('parse-transaction')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  parseTransaction(@Body() dto: ParseTransactionDto) {
    return this.aiService.parseTransaction(dto.text);
  }
}
