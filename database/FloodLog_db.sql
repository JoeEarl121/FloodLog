floodlog_db-- MySQL dump 10.13  Distrib 8.4.13, for Win64 (x86_64)
--
-- Host: localhost    Database: floodlog_db
-- ------------------------------------------------------
-- Server version	8.4.13

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Submission copy: reporter details and sample locations/descriptions have been fictionalized.
-- The demo admin password_hash is a placeholder; create a fresh admin account before login testing.
-- Current Database: `floodlog_db`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `floodlog_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `floodlog_db`;

--
-- Table structure for table `admin`
--

DROP TABLE IF EXISTS `admin`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin` (
  `admin_id` int NOT NULL AUTO_INCREMENT,
  `full_name` varchar(100) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`admin_id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin`
--

LOCK TABLES `admin` WRITE;
/*!40000 ALTER TABLE `admin` DISABLE KEYS */;
INSERT INTO `admin` VALUES (1,'FloodLog Demo Administrator','demo_admin01','REPLACE_WITH_BCRYPT_HASH_BEFORE_LOGIN','2026-12-10 18:48:11'),(2,'FloodLog Demo Reviewer','demo_admin02','REPLACE_WITH_BCRYPT_HASH_BEFORE_LOGIN','2026-12-12 13:16:57'),(3,'FloodLog Demo Supervisor','demo_admin03','REPLACE_WITH_BCRYPT_HASH_BEFORE_LOGIN','2026-12-12 17:18:50');
/*!40000 ALTER TABLE `admin` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `flood_alert`
--

DROP TABLE IF EXISTS `flood_alert`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `flood_alert` (
  `alert_id` int NOT NULL AUTO_INCREMENT,
  `location_id` int NOT NULL,
  `alert_type` varchar(50) NOT NULL,
  `message` text NOT NULL,
  `report_count` int unsigned NOT NULL,
  `period_start` datetime NOT NULL,
  `period_end` datetime NOT NULL,
  `status` enum('Active','Acknowledged','Resolved') NOT NULL DEFAULT 'Active',
  `triggered_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` datetime DEFAULT NULL,
  PRIMARY KEY (`alert_id`),
  KEY `idx_alert_status` (`status`),
  KEY `idx_alert_location` (`location_id`),
  CONSTRAINT `fk_alert_location` FOREIGN KEY (`location_id`) REFERENCES `location` (`location_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `flood_alert`
--

LOCK TABLES `flood_alert` WRITE;
/*!40000 ALTER TABLE `flood_alert` DISABLE KEYS */;
INSERT INTO `flood_alert` VALUES (1,4,'CRITICAL_WATER','Critical water level detected at the reported location: 100 cm.',1,'2026-12-12 14:41:44','2026-12-12 14:41:44','Active','2026-12-12 14:41:44',NULL),(2,5,'RISING_WATER','Water level increased from 40.00 cm to 60.00 cm during the monitoring period.',2,'2026-12-12 14:43:27','2026-12-12 14:43:54','Active','2026-12-12 14:43:54',NULL),(3,5,'REPEATED_REPORTS','Multiple active flood reports were submitted from this location.',2,'2026-12-12 14:43:54','2026-12-12 14:43:54','Resolved','2026-12-12 14:43:54','2026-12-12 15:02:59'),(4,5,'CRITICAL_WATER','Critical water level detected at the reported location: 85 cm.',1,'2026-12-12 14:44:25','2026-12-12 14:44:25','Acknowledged','2026-12-12 14:44:25',NULL),(5,8,'CRITICAL_WATER','Critical water level detected at the reported location: 80 cm.',1,'2026-12-12 16:45:22','2026-12-12 16:45:22','Active','2026-12-12 16:45:22',NULL),(6,8,'RISING_WATER','Water level increased from 80.00 cm to 99.99 cm during the monitoring period.',2,'2026-12-12 16:45:22','2026-12-12 16:45:56','Active','2026-12-12 16:45:56',NULL),(7,8,'REPEATED_REPORTS','Multiple active flood reports were submitted from this location.',2,'2026-12-12 16:45:56','2026-12-12 16:45:56','Active','2026-12-12 16:45:56',NULL);
/*!40000 ALTER TABLE `flood_alert` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `flood_report`
--

DROP TABLE IF EXISTS `flood_report`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `flood_report` (
  `report_id` int NOT NULL AUTO_INCREMENT,
  `location_id` int NOT NULL,
  `reporter_id` int NOT NULL,
  `reviewed_by_admin_id` int DEFAULT NULL,
  `water_level_cm` decimal(6,2) NOT NULL,
  `severity` enum('Low','Moderate','High','Critical') NOT NULL,
  `description` text,
  `status` enum('Pending','Verified','Monitoring','Resolved','Rejected') NOT NULL DEFAULT 'Pending',
  `observed_at` datetime NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`report_id`),
  KEY `fk_report_location` (`location_id`),
  KEY `fk_report_reporter` (`reporter_id`),
  KEY `fk_report_admin` (`reviewed_by_admin_id`),
  KEY `idx_report_status` (`status`),
  KEY `idx_report_observed_at` (`observed_at`),
  CONSTRAINT `fk_report_admin` FOREIGN KEY (`reviewed_by_admin_id`) REFERENCES `admin` (`admin_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_report_location` FOREIGN KEY (`location_id`) REFERENCES `location` (`location_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_report_reporter` FOREIGN KEY (`reporter_id`) REFERENCES `reporter` (`reporter_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `flood_report`
--

LOCK TABLES `flood_report` WRITE;
/*!40000 ALTER TABLE `flood_report` DISABLE KEYS */;
INSERT INTO `flood_report` VALUES (1,1,1,2,65.00,'High','Floodwater is rising near several residential houses.','Resolved','2026-12-10 07:30:00','2026-12-10 19:15:00'),(2,2,2,1,20.00,'Moderate','Water is accumulating near a blocked roadside drainage canal.','Resolved','2026-12-11 17:05:51','2026-12-12 01:05:51'),(3,3,3,2,50.00,'High','Residents reported rising water along the main access road.','Verified','2026-12-12 05:23:03','2026-12-12 13:23:03'),(4,2,4,2,80.00,'Critical','Floodwater has entered the lower portion of nearby homes.','Verified','2026-12-12 05:34:43','2026-12-12 13:34:43'),(5,2,5,2,50.00,'High','Heavy rainfall has caused water to collect in the residential area.','Verified','2026-12-12 06:01:21','2026-12-12 14:01:21'),(8,4,8,NULL,100.00,'Critical','Floodwater has reached the roadside and is approaching nearby homes.','Pending','2026-12-12 14:41:44','2026-12-12 14:41:44'),(9,5,9,NULL,40.00,'Moderate','Shallow floodwater is present near the community footpath.','Pending','2026-12-12 14:43:27','2026-12-12 14:43:28'),(10,5,10,NULL,60.00,'High','Water levels have increased around the drainage channel.','Pending','2026-12-12 14:43:54','2026-12-12 14:43:54'),(11,5,11,NULL,85.00,'Critical','Rapidly rising water has affected the nearby residential area.','Pending','2026-12-12 14:44:25','2026-12-12 14:44:25'),(12,6,12,NULL,20.00,'Moderate','Residents observed water accumulation beside the local access road.','Pending','2026-12-12 15:35:29','2026-12-12 15:35:29'),(13,7,13,NULL,30.00,'Moderate','Floodwater is spreading across a low-lying section of the barangay.','Pending','2026-12-12 15:48:11','2026-12-12 15:48:11'),(14,8,14,NULL,80.00,'Critical','Seawater has reached the roadside near the coastal community.','Pending','2026-12-12 16:45:22','2026-12-12 16:45:22'),(15,8,15,NULL,99.99,'Critical','Floodwater is approaching homes along the coastal road.','Pending','2026-12-12 16:45:56','2026-12-12 16:45:56'),(16,9,16,NULL,10.00,'Low','Minor water accumulation was observed after rainfall.','Pending','2026-12-12 17:25:22','2026-12-12 17:25:23'),(17,10,17,NULL,20.00,'Moderate','Water is beginning to collect along the roadside drainage.','Pending','2026-12-12 17:25:32','2026-12-12 17:25:32'),(18,11,18,NULL,29.98,'Moderate','Moderate flooding was observed near the community pathway.','Pending','2026-12-12 17:25:40','2026-12-12 17:25:40'),(19,12,19,NULL,39.98,'Moderate','Residents reported rising water in a low-lying purok.','Pending','2026-12-12 17:25:47','2026-12-12 17:25:47'),(20,13,20,NULL,50.00,'High','Floodwater is moving toward nearby residential properties.','Pending','2026-12-12 17:25:55','2026-12-12 17:25:55');
/*!40000 ALTER TABLE `flood_report` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `location`
--

DROP TABLE IF EXISTS `location`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `location` (
  `location_id` int NOT NULL AUTO_INCREMENT,
  `barangay` varchar(100) NOT NULL,
  `purok` varchar(100) NOT NULL,
  PRIMARY KEY (`location_id`),
  UNIQUE KEY `barangay` (`barangay`,`purok`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `location`
--

LOCK TABLES `location` WRITE;
/*!40000 ALTER TABLE `location` DISABLE KEYS */;
INSERT INTO `location` VALUES (1,'San Isidro','Purok 1'),(2,'San Isidro','Purok 2'),(3,'Santa Maria','Purok 1'),(4,'Santa Maria','Purok 2'),(5,'Riverside','Purok 1'),(6,'Riverside','Purok 2'),(7,'Westfield','Purok 1'),(8,'Westfield','Purok 2'),(9,'Eastview','Purok 1'),(10,'Eastview','Purok 2'),(11,'Northvale','Purok 1'),(12,'Northvale','Purok 2'),(13,'Southridge','Purok 1');
/*!40000 ALTER TABLE `location` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reporter`
--

DROP TABLE IF EXISTS `reporter`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reporter` (
  `reporter_id` int NOT NULL AUTO_INCREMENT,
  `reporter_name` varchar(100) NOT NULL,
  `contact_num` varchar(20) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`reporter_id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reporter`
--

LOCK TABLES `reporter` WRITE;
/*!40000 ALTER TABLE `reporter` DISABLE KEYS */;
INSERT INTO `reporter` VALUES (1,'Alex Rivera',NULL,'2026-12-10 19:15:00'),(2,'Jamie Santos',NULL,'2026-12-12 01:05:51'),(3,'Taylor Cruz',NULL,'2026-12-12 13:23:03'),(4,'Morgan Reyes',NULL,'2026-12-12 13:34:43'),(5,'Casey Flores',NULL,'2026-12-12 14:01:21'),(6,'Riley Garcia',NULL,'2026-12-12 14:03:31'),(7,'Jordan Lim',NULL,'2026-12-12 14:20:16'),(8,'Avery Dela Cruz',NULL,'2026-12-12 14:41:44'),(9,'Sam Mendoza',NULL,'2026-12-12 14:43:28'),(10,'Drew Bautista',NULL,'2026-12-12 14:43:54'),(11,'Robin Aquino',NULL,'2026-12-12 14:44:25'),(12,'Cameron Lopez',NULL,'2026-12-12 15:35:29'),(13,'Skyler Ramos',NULL,'2026-12-12 15:48:11'),(14,'Parker Villanueva',NULL,'2026-12-12 16:45:22'),(15,'Quinn Castillo',NULL,'2026-12-12 16:45:56'),(16,'Emery Torres',NULL,'2026-12-12 17:25:23'),(17,'Finley Navarro',NULL,'2026-12-12 17:25:32'),(18,'Reese Gonzales',NULL,'2026-12-12 17:25:40'),(19,'Dakota Valdez',NULL,'2026-12-12 17:25:47'),(20,'Harper Diaz',NULL,'2026-12-12 17:25:55');
/*!40000 ALTER TABLE `reporter` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-12 18:19:18
