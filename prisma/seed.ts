import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Sembrando base de datos...')

  // Create default channels
  const channels = await Promise.all([
    prisma.channel.upsert({
      where: { name: 'email' },
      update: {},
      create: {
        name: 'email',
        label: 'Email',
        description: 'Enviar mensajes por correo electrónico usando SMTP',
        enabled: true,
        config: JSON.stringify({
          type: 'smtp',
          requiresConfig: ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS'],
        }),
      },
    }),
    prisma.channel.upsert({
      where: { name: 'telegram' },
      update: {},
      create: {
        name: 'telegram',
        label: 'Telegram',
        description: 'Enviar mensajes a través de la API de Telegram Bot',
        enabled: true,
        config: JSON.stringify({
          type: 'telegram',
          requiresConfig: ['TELEGRAM_BOT_TOKEN'],
        }),
      },
    }),
    prisma.channel.upsert({
      where: { name: 'sms' },
      update: {},
      create: {
        name: 'sms',
        label: 'SMS',
        description: 'Enviar mensajes SMS a través de Twilio',
        enabled: true,
        config: JSON.stringify({
          type: 'twilio',
          requiresConfig: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_PHONE_NUMBER'],
        }),
      },
    }),
  ])

  console.log(`Creados ${channels.length} canales`)

  // Create demo user
  const hashedPassword = await hash('demo123', 12)
  
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      email: 'demo@example.com',
      password: hashedPassword,
      name: 'Usuario Demo',
      role: 'admin',
    },
  })

  console.log(`Usuario demo creado: ${demoUser.email}`)

  // Create demo contacts
  const contacts = await Promise.all([
    prisma.contact.upsert({
      where: { id: 'demo-contact-1' },
      update: {},
      create: {
        id: 'demo-contact-1',
        name: 'Juan Pérez',
        email: 'juan@ejemplo.com',
        phone: '+1234567890',
        telegram: '@juanperez',
        notes: 'Cliente VIP, prefiere comunicación por email',
        tags: JSON.stringify(['vip', 'cliente']),
        userId: demoUser.id,
      },
    }),
    prisma.contact.upsert({
      where: { id: 'demo-contact-2' },
      update: {},
      create: {
        id: 'demo-contact-2',
        name: 'María García',
        email: 'maria@ejemplo.com',
        phone: '+0987654321',
        telegram: '@mariagarcia',
        notes: 'Prefiere Telegram para mensajes rápidos',
        tags: JSON.stringify(['cliente']),
        userId: demoUser.id,
      },
    }),
    prisma.contact.upsert({
      where: { id: 'demo-contact-3' },
      update: {},
      create: {
        id: 'demo-contact-3',
        name: 'Carlos López',
        email: 'carlos@empresa.com',
        phone: '+1122334455',
        notes: 'Socio de negocios',
        tags: JSON.stringify(['socio', 'negocio']),
        userId: demoUser.id,
      },
    }),
  ])

  console.log(`Creados ${contacts.length} contactos de demostración`)

  // Create some demo messages
  const emailChannel = channels.find((c) => c.name === 'email')!
  const telegramChannel = channels.find((c) => c.name === 'telegram')!

  const messages = await Promise.all([
    prisma.message.create({
      data: {
        content: '¡Hola Juan! Bienvenido a nuestra plataforma de mensajería.',
        direction: 'outbound',
        status: 'sent',
        channelId: emailChannel.id,
        contactId: contacts[0].id,
        userId: demoUser.id,
        sentAt: new Date(Date.now() - 3600000), // 1 hour ago
      },
    }),
    prisma.message.create({
      data: {
        content: '¡Gracias por contactarnos! ¿Cómo puedo ayudarte hoy?',
        direction: 'inbound',
        status: 'delivered',
        channelId: emailChannel.id,
        contactId: contacts[0].id,
        userId: demoUser.id,
        sentAt: new Date(Date.now() - 1800000), // 30 min ago
      },
    }),
    prisma.message.create({
      data: {
        content: 'Actualización: ¡Tu pedido ha sido enviado!',
        direction: 'outbound',
        status: 'delivered',
        channelId: telegramChannel.id,
        contactId: contacts[1].id,
        userId: demoUser.id,
        sentAt: new Date(Date.now() - 7200000), // 2 hours ago
      },
    }),
  ])

  console.log(`Creados ${messages.length} mensajes de demostración`)

  console.log('¡Siembra completada exitosamente!')
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
