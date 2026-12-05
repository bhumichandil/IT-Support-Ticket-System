package com.itsupport.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;
import com.itsupport.model.SLA;

public interface SLARepository extends MongoRepository<SLA, String> {

    Optional<SLA> findByTicketId(String ticketId);

    List<SLA> findByTicketIdIn(List<String> ticketIds);

    void deleteByTicketId(String ticketId);
}