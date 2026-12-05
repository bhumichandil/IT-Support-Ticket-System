
package com.itsupport.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.itsupport.model.Feedback;

public interface FeedbackRepository extends MongoRepository<Feedback, String> {

    List<Feedback> findByTicketId(String ticketId);

    List<Feedback> findByAgentId(String agentId);

    List<Feedback> findByEmployeeId(String employeeId);

    boolean existsByTicketIdAndEmployeeId(String ticketId, String employeeId);
}
