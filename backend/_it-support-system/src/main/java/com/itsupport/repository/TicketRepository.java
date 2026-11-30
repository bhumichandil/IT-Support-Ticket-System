
package com.itsupport.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import com.itsupport.model.Ticket;

public interface TicketRepository extends MongoRepository<Ticket, String> {

}
