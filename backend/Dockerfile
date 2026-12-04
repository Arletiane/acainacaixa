# Build multi-estágio do backend. Usa a imagem Maven oficial em vez de ./mvnw
# para não depender do wrapper dentro do contexto de build.
FROM maven:3.9.11-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/acai-no-caixa-1.0.0.jar app.jar
ENV TZ=America/Sao_Paulo
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
