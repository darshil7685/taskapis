# 1. Install packages
npm install

# 2. Replace credentials in .env file:
#    DATABASE_URL="db-url"
#    JWT_SECRET="random-secret"
#    JWT_EXPIRES_IN=3600
#    PORT=4000
#    RABBITMQ_URL="amqp://guest:guest@localhost:5672"
#    MAIL_HOST="localhost"
#    MAIL_PORT=1025
#    MAIL_FROM="tasks@localhost"
#    MAIL_TO="you@example.com"

# 3. Start RabbitMQ and MailHog (for local emails)
docker compose up -d

# 4. Create the database tables
npx prisma migrate deploy

# 5. Start the app in dev
npm run start:dev

# 6. swagger docs
http://localhost:4000/docs

# 7. MailHog inbox (task-created emails)
http://localhost:8025

# 8. RabbitMQ management UI
http://localhost:15672  (guest / guest)