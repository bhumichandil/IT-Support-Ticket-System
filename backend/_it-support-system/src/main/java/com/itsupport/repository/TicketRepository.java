
package com.itsupport.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import com.itsupport.model.Ticket;

public interface TicketRepository extends MongoRepository<Ticket, String> {

    List<Ticket> findByEmployeeId(String employeeId);

    List<Ticket> findByAssignedAgentId(String assignedAgentId);

    long countByStatus(String status);

    long countByAssignedAgentIdIsNull();

    long countByPriority(String priority);

    long countByAssignedAgentId(String assignedAgentId);

    long countByEmployeeId(String employeeId);

    long countByEmployeeIdAndStatus(String employeeId, String status);
}
