# Step 1: Use an official Node.js image as the build environment
FROM node:18-alpine AS builder

# Set working directory inside container
WORKDIR /app

# Copy package files first (better caching)
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy rest of the source code
COPY . .

# Build the production-ready app
ENV NEXT_DISABLE_ESLINT=true
ENV NEXT_DISABLE_ESLINT_PLUGIN=true
ENV NEXT_DISABLE_TYPECHECK=true
RUN npm run build

# Step 2: Use a lightweight web server for the final image
FROM node:18-alpine AS runner

WORKDIR /app

# Copy only the built output and necessary files from builder stage
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json

# Install only production dependencies
RUN npm install --omit=dev

# Expose the port Next.js runs on
EXPOSE 3000

# Set environment variable for production
ENV NODE_ENV=production

# Start the app
CMD ["npm", "start"]