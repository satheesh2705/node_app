# Use official Node image
FROM node:18-alpine

# Create app directory inside container
WORKDIR /app

# Copy only package files first (for cache)
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy rest of the app
COPY . .

# Expose app port (change if needed)
EXPOSE 3000

# Start the app
CMD ["npm", "start"]
