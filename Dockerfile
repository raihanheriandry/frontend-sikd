# Image produksi Frontend SIKopDes.
# Folder dist/ dibangun di job build CI dengan VITE_KD1_URL ... VITE_KD5_URL,
# lalu image ini hanya menyajikannya lewat nginx di port 5173.
# Untuk mencoba di lokal: npm run build-only, lalu docker build -t sikopdes-fe .
FROM nginx:1.27-alpine
RUN rm -rf /usr/share/nginx/html/*
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/ /usr/share/nginx/html/
EXPOSE 5173
CMD ["nginx", "-g", "daemon off;"]
