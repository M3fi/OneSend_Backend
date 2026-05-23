// Dependency Injection Container
// Centralizes dependency instantiation and wiring

import type { IHashService, IJwtService, IChannelAdapter, IStorageService } from '@/src/domain/ports'
import type { IUserRepository } from '@/src/domain/repositories/IUserRepository'
import type { IContactRepository } from '@/src/domain/repositories/IContactRepository'
import type { IChannelRepository } from '@/src/domain/repositories/IChannelRepository'
import type { IMessageRepository } from '@/src/domain/repositories/IMessageRepository'
import type { IBulkCampaignRepository } from '@/src/domain/repositories/IBulkCampaignRepository'

import { PrismaUserRepository } from '../repositories/PrismaUserRepository'
import { PrismaContactRepository } from '../repositories/PrismaContactRepository'
import { PrismaChannelRepository } from '../repositories/PrismaChannelRepository'
import { PrismaMessageRepository } from '../repositories/PrismaMessageRepository'
import { PrismaBulkCampaignRepository } from '../repositories/PrismaBulkCampaignRepository'
import { HashService } from '../services/HashService'
import { JwtService } from '../services/JwtService'
import { CloudinaryStorageService } from '../services/CloudinaryStorageService'
import { env } from '@/src/shared/config/env'
import { ChannelFactory } from '../services/channels/ChannelFactory'

import {
  LoginUseCase,
  RegisterUseCase,
  GetCurrentUserUseCase,
} from '@/src/application/use-cases/auth'
import {
  CreateContactUseCase,
  GetContactsUseCase,
  GetContactByIdUseCase,
  UpdateContactUseCase,
  DeleteContactUseCase,
  GetContactTagsUseCase,
} from '@/src/application/use-cases/contacts'
import {
  SendMessageUseCase,
  BulkSendUseCase,
  GetMessagesUseCase,
  GetMessageByIdUseCase,
  GetConversationHistoryUseCase,
  GetConversationsSummaryUseCase,
} from '@/src/application/use-cases/messages'
import {
  GetChannelsUseCase,
  GetChannelByIdUseCase,
  ToggleChannelUseCase,
  GetEnabledChannelsUseCase,
} from '@/src/application/use-cases/channels'
import {
  CreateCampaignUseCase,
  LoadSpreadsheetUseCase,
  GetCampaignsUseCase,
  GetCampaignByIdUseCase,
  ProcessCampaignRowUseCase,
  RunCampaignUseCase,
} from '@/src/application/use-cases/bulk-campaigns'

// ==========================================
// REPOSITORY INSTANCES
// ==========================================
const userRepository: IUserRepository = new PrismaUserRepository()
const contactRepository: IContactRepository = new PrismaContactRepository()
const channelRepository: IChannelRepository = new PrismaChannelRepository()
const messageRepository: IMessageRepository = new PrismaMessageRepository()
const bulkCampaignRepository: IBulkCampaignRepository = new PrismaBulkCampaignRepository()

// ==========================================
// SERVICE INSTANCES
// ==========================================
const hashService: IHashService = new HashService()
const jwtService: IJwtService = new JwtService()
const storageService: IStorageService = new CloudinaryStorageService()
const channelAdapters: Map<string, IChannelAdapter> = ChannelFactory.getAdapters()

// ==========================================
// USE CASE INSTANCES
// ==========================================

// Auth Use Cases
export const loginUseCase = new LoginUseCase(userRepository, hashService, jwtService)
export const registerUseCase = new RegisterUseCase(userRepository, hashService, jwtService)
export const getCurrentUserUseCase = new GetCurrentUserUseCase(userRepository)

// Contact Use Cases
export const createContactUseCase = new CreateContactUseCase(contactRepository)
export const getContactsUseCase = new GetContactsUseCase(contactRepository)
export const getContactByIdUseCase = new GetContactByIdUseCase(contactRepository)
export const updateContactUseCase = new UpdateContactUseCase(contactRepository)
export const deleteContactUseCase = new DeleteContactUseCase(contactRepository)
export const getContactTagsUseCase = new GetContactTagsUseCase(contactRepository)

// Message Use Cases
export const sendMessageUseCase = new SendMessageUseCase(
  messageRepository,
  contactRepository,
  channelRepository,
  channelAdapters
)
export const bulkSendUseCase = new BulkSendUseCase(
  contactRepository,
  channelRepository,
  messageRepository,
  channelAdapters
)
export const getMessagesUseCase = new GetMessagesUseCase(
  messageRepository,
  channelRepository,
  contactRepository
)
export const getMessageByIdUseCase = new GetMessageByIdUseCase(
  messageRepository,
  channelRepository,
  contactRepository
)
export const getConversationHistoryUseCase = new GetConversationHistoryUseCase(
  messageRepository,
  channelRepository,
  contactRepository
)
export const getConversationsSummaryUseCase = new GetConversationsSummaryUseCase(messageRepository)

// Channel Use Cases
export const getChannelsUseCase = new GetChannelsUseCase(channelRepository)
export const getChannelByIdUseCase = new GetChannelByIdUseCase(channelRepository)
export const toggleChannelUseCase = new ToggleChannelUseCase(channelRepository)
export const getEnabledChannelsUseCase = new GetEnabledChannelsUseCase(channelRepository)

// Bulk Campaign Use Cases
export const createCampaignUseCase = new CreateCampaignUseCase(bulkCampaignRepository)
export const loadSpreadsheetUseCase = new LoadSpreadsheetUseCase(bulkCampaignRepository)
export const getCampaignsUseCase = new GetCampaignsUseCase(bulkCampaignRepository)
export const getCampaignByIdUseCase = new GetCampaignByIdUseCase(bulkCampaignRepository)
export const processCampaignRowUseCase = new ProcessCampaignRowUseCase(
  contactRepository,
  channelRepository,
  sendMessageUseCase
)
export const runCampaignUseCase = new RunCampaignUseCase(
  bulkCampaignRepository,
  processCampaignRowUseCase,
  env.CAMPAIGN_BATCH_SIZE,
  env.CAMPAIGN_DELAY_MS
)

// ==========================================
// EXPORT SERVICES FOR DIRECT USE
// ==========================================
export { jwtService, hashService, storageService, bulkCampaignRepository }

// ==========================================
// CONTAINER OBJECT (Alternative access pattern)
// ==========================================
export const container = {
  // Repositories
  userRepository,
  contactRepository,
  channelRepository,
  messageRepository,
  bulkCampaignRepository,

  // Services
  hashService,
  jwtService,
  storageService,
  channelAdapters,

  // Auth Use Cases
  loginUseCase,
  registerUseCase,
  getCurrentUserUseCase,

  // Contact Use Cases
  createContactUseCase,
  getContactsUseCase,
  getContactByIdUseCase,
  updateContactUseCase,
  deleteContactUseCase,
  getContactTagsUseCase,

  // Message Use Cases
  sendMessageUseCase,
  bulkSendUseCase,
  getMessagesUseCase,
  getMessageByIdUseCase,
  getConversationHistoryUseCase,
  getConversationsSummaryUseCase,

  // Channel Use Cases
  getChannelsUseCase,
  getChannelByIdUseCase,
  toggleChannelUseCase,
  getEnabledChannelsUseCase,

  // Bulk Campaign Use Cases
  createCampaignUseCase,
  loadSpreadsheetUseCase,
  getCampaignsUseCase,
  getCampaignByIdUseCase,
  processCampaignRowUseCase,
  runCampaignUseCase,
}
