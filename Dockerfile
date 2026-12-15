# Runs JobFit AI as a small Node web server.
#   docker build -t jobfit-ai .
#   docker run -p 8888:8888 -e ANTHROPIC_API_KEY=your-key jobfit-ai
#   docker run -p 8888:8888 jobfit-ai --mock        (fake AI answer, no key needed)
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY public ./public
COPY netlify ./netlify
COPY dev-server.mjs ./
ENV PORT=8888
EXPOSE 8888
USER node
ENTRYPOINT ["node", "dev-server.mjs"]
