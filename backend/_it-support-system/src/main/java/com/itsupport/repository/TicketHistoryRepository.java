
package com.itsupport.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import com.itsupport.model.TicketHistory;

public interface TicketHistoryRepository
        extends MongoRepository<TicketHistory, String> {

    List<TicketHistory> findByTicketIdOrderByCreatedAtAsc(String ticketId);
}
