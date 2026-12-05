package com.itsupport;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;
@EnableScheduling
@SpringBootApplication
public class ItSupportSystemApplication {

	public static void main(String[] args) {
		SpringApplication.run(ItSupportSystemApplication.class, args);
	}

}
