FROM dart:3.12 AS build
WORKDIR /app
COPY pubspec.yaml pubspec.lock* /app/
RUN dart pub get
COPY . /app
RUN dart compile exe bin/server.dart -o /app/tax-engine --target-os=linux

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/tax-engine /app/tax-engine
EXPOSE 8080
CMD ["/app/tax-engine"]
