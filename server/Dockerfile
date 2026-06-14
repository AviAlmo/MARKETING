# ============================================================================
#  Dockerfile (server) — בנייה והרצה של שרת ה-Java בשני שלבים.
#  שלב 1 בונה את ה-JAR עם Maven (אין צורך ב-JDK/Maven מקומיים).
#  שלב 2 מריץ את ה-JAR על תמונת JRE קטנה.
# ============================================================================

# ---------- שלב בנייה ----------
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
# קודם רק ה-pom — לניצול מטמון שכבות (תלויות יורדות פעם אחת)
COPY pom.xml .
RUN mvn -q -e -B dependency:go-offline
# ואז קוד המקור
COPY src ./src
RUN mvn -q -B clean package -DskipTests

# ---------- שלב הרצה ----------
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
