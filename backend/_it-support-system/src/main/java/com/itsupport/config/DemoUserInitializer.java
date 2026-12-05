
package com.itsupport.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.itsupport.model.User;
import com.itsupport.repository.UserRepository;

@Configuration
public class DemoUserInitializer {

    @Bean
    public CommandLineRunner seedDemoUsers(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${demo.admin.password:}") String adminPassword,
            @Value("${demo.agent.password:}") String agentPassword,
            @Value("${demo.employee.password:}") String employeePassword) {

        return args -> {
            ensureUser(userRepository, passwordEncoder,
                    "Bhumi", "demo.admin@itsupport.com", adminPassword, "ADMIN");

            ensureUser(userRepository, passwordEncoder,
                    "Priya Sharma", "demo.agent@itsupport.com", agentPassword, "AGENT");

            ensureUser(userRepository, passwordEncoder,
                    "Neha Kapoor", "demo.employee@itsupport.com", employeePassword, "EMPLOYEE");
        };
    }

    private void ensureUser(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            String name,
            String email,
            String rawPassword,
            String role) {

        if (rawPassword == null || rawPassword.isBlank()) {
            return;
        }

        if (userRepository.existsByEmail(email)) {
            return;
        }

        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRole(role);

        userRepository.save(user);
    }
}
