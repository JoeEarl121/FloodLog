-- MySQL dump 10.13  Distrib 8.4.13, for Win64 (x86_64)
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
INSERT INTO `admin` VALUES (1,'FloodLog Admin 01','admin01','$2b$12$q/xAc/9XOWFnZNSuc/BlVu5obiScmqi.mgoRLdL/RcsoRywNFwsCS','2026-12-10 18:48:11'),(2,'FloodLog Admin 02','admin02','$2b$12$VhzGGB.Vbitg8jyWtr87Y.f4TouSg8lP9aNG.CzgR.DcvzCgDuvay','2026-12-12 13:16:57'),(3,'FloodLog Admin 03','admin03','$2b$12$GtyNQH/bbBsHmBiSktztFe12hf47oifnCVGzi0kSVeSEJkezpxnc.','2026-12-12 17:18:50');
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
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `flood_report`
--

LOCK TABLES `flood_report` WRITE;
/*!40000 ALTER TABLE `flood_report` DISABLE KEYS */;
INSERT INTO `flood_report` VALUES (1,1,1,2,65.00,'High','Floodwater was observed along a residential road after heavy rainfall.','Resolved','2026-12-10 07:30:00','2026-12-10 19:15:00'),(2,2,2,1,20.00,'Moderate','Water accumulated near a roadside drainage canal.','Resolved','2026-12-11 17:05:51','2026-12-12 01:05:51'),(3,3,3,2,50.00,'High','Residents reported rising water near the main access road.','Verified','2026-12-12 05:23:03','2026-12-12 13:23:03'),(4,2,4,2,80.00,'Critical','Floodwater reached the lower areas of nearby houses.','Verified','2026-12-12 05:34:43','2026-12-12 13:34:43'),(5,2,5,2,50.00,'High','Rainwater collected in a low-lying residential area.','Verified','2026-12-12 06:01:21','2026-12-12 14:01:21'),(8,4,8,NULL,100.00,'Critical','Floodwater reached the roadside and approached nearby homes.','Pending','2026-12-12 14:41:44','2026-12-12 14:41:44'),(9,5,9,NULL,40.00,'Moderate','Shallow floodwater was observed near a community pathway.','Pending','2026-12-12 14:43:27','2026-12-12 14:43:28'),(10,5,10,NULL,60.00,'High','Water levels increased near a drainage canal.','Pending','2026-12-12 14:43:54','2026-12-12 14:43:54'),(11,5,11,NULL,85.00,'Critical','Rapidly rising water affected a nearby residential area.','Pending','2026-12-12 14:44:25','2026-12-12 14:44:25'),(12,6,12,NULL,20.00,'Moderate','Water accumulated beside a local access road.','Pending','2026-12-12 15:35:29','2026-12-12 15:35:29'),(13,7,13,NULL,30.00,'Moderate','Floodwater spread across a low-lying section of the barangay.','Pending','2026-12-12 15:48:11','2026-12-12 15:48:11'),(14,8,14,NULL,80.00,'Critical','Floodwater reached the roadside near the community.','Pending','2026-12-12 16:45:22','2026-12-12 16:45:22'),(15,8,15,NULL,99.99,'Critical','Rising floodwater approached houses along the road.','Pending','2026-12-12 16:45:56','2026-12-12 16:45:56'),(16,9,16,NULL,10.00,'Low','Minor water accumulation was observed after rainfall.','Pending','2026-12-12 17:25:22','2026-12-12 17:25:23'),(17,10,17,NULL,20.00,'Moderate','Water began collecting near roadside drainage.','Pending','2026-12-12 17:25:32','2026-12-12 17:25:32'),(18,11,18,NULL,29.98,'Moderate','Moderate flooding was observed near a residential pathway.','Pending','2026-12-12 17:25:40','2026-12-12 17:25:40'),(19,12,19,NULL,39.98,'Moderate','Residents reported rising water in a low-lying area.','Pending','2026-12-12 17:25:47','2026-12-12 17:25:47'),(20,13,20,NULL,50.00,'High','Floodwater moved toward nearby residential properties.','Pending','2026-12-12 17:25:55','2026-12-12 17:25:55'),(21,14,21,NULL,80.00,'Critical','test ni hehe','Pending','2026-12-14 14:01:19','2026-12-14 22:01:20');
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
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `location`
--

LOCK TABLES `location` WRITE;
/*!40000 ALTER TABLE `location` DISABLE KEYS */;
INSERT INTO `location` VALUES (16,'2','2'),(15,'asd','asd'),(14,'BARANGGAY TEST','PUROK TEST'),(12,'Cambanay','Purok 2'),(8,'Cogon-Cruz','Purok 2'),(7,'Dunggoan','Purok 1'),(11,'Guinacot','Purok 1'),(5,'Guinsay','Purok 1'),(3,'Looc','Purok 1'),(1,'Maslog','Purok 1'),(4,'Poblacion','Purok 3'),(2,'Sabang','Purok 2'),(10,'Suba','Purok 2'),(9,'Taboc','Purok 1'),(13,'Taytay','Purok 1'),(6,'Tuburan Sur','Purok 2');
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
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reporter`
--

LOCK TABLES `reporter` WRITE;
/*!40000 ALTER TABLE `reporter` DISABLE KEYS */;
INSERT INTO `reporter` VALUES (1,'Arjun Bryle Wagas','091234567890','2026-12-10 19:15:00'),(2,'Jung Ahn','091234567890','2026-12-12 01:05:51'),(3,'KJ Endico','091234567890','2026-12-12 13:23:03'),(4,'Joe Earl Mangitngit','091234567890','2026-12-12 13:34:43'),(5,'Kent Marwen Bohol','091234567890','2026-12-12 14:01:21'),(6,'Nino Jay Batucan','091234567890','2026-12-12 14:03:31'),(7,'Rica Leonor','091234567890','2026-12-12 14:20:16'),(8,'Elisha Caitlin','091234567890','2026-12-12 14:41:44'),(9,'Erica Monte','091234567890','2026-12-12 14:43:28'),(10,'Thomas Mark','091234567890','2026-12-12 14:43:54'),(11,'Kenneth Pagal','091234567890','2026-12-12 14:44:25'),(12,'Alice Gou','091234567890','2026-12-12 15:35:29'),(13,'Regner Bilacaol','091234567890','2026-12-12 15:48:11'),(14,'Carl Enrique Morata',NULL,'2026-12-12 16:45:22'),(15,'Sam Adonis Morata',NULL,'2026-12-12 16:45:56'),(16,'Jake Batucan',NULL,'2026-12-12 17:25:23'),(17,'Lester Batulan',NULL,'2026-12-12 17:25:32'),(18,'Jet Aime Bohol',NULL,'2026-12-12 17:25:40'),(19,'Jonalyn Lamisa',NULL,'2026-12-12 17:25:47'),(20,'Arjun Bryle Wagas',NULL,'2026-12-12 17:25:55'),(21,'FINAL  TEST','# TEST','2026-12-14 22:01:20'),(22,'asd','asd','2026-12-14 22:06:58'),(23,'312','123','2026-12-14 22:08:17');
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

-- Dump completed on 2026-12-14 22:32:04
