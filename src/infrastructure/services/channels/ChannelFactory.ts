// Channel Factory
// Creates and manages channel adapters

import type { IChannelAdapter } from './IChannelAdapter'
import { EmailAdapter } from './EmailAdapter'
import { TelegramAdapter } from './TelegramAdapter'
import { SmsAdapter } from './SmsAdapter'

export class ChannelFactory {
  private static adapters: Map<string, IChannelAdapter> | null = null

  // Get all registered channel adapters
  static getAdapters(): Map<string, IChannelAdapter> {
    if (!ChannelFactory.adapters) {
      ChannelFactory.adapters = new Map()
      
      // Register all available adapters
      const emailAdapter = new EmailAdapter()
      const telegramAdapter = new TelegramAdapter()
      const smsAdapter = new SmsAdapter()

      ChannelFactory.adapters.set(emailAdapter.channelName, emailAdapter)
      ChannelFactory.adapters.set(telegramAdapter.channelName, telegramAdapter)
      ChannelFactory.adapters.set(smsAdapter.channelName, smsAdapter)
    }

    return ChannelFactory.adapters
  }

  // Get a specific adapter by channel name
  static getAdapter(channelName: string): IChannelAdapter | undefined {
    return ChannelFactory.getAdapters().get(channelName)
  }

  // Check if an adapter exists for a channel
  static hasAdapter(channelName: string): boolean {
    return ChannelFactory.getAdapters().has(channelName)
  }

  // Get list of available channel names
  static getAvailableChannels(): string[] {
    return Array.from(ChannelFactory.getAdapters().keys())
  }

  // Get status of all adapters
  static getAdaptersStatus(): Array<{
    channelName: string
    isConfigured: boolean
  }> {
    const adapters = ChannelFactory.getAdapters()
    return Array.from(adapters.entries()).map(([name, adapter]) => ({
      channelName: name,
      isConfigured: adapter.isConfigured(),
    }))
  }
}
