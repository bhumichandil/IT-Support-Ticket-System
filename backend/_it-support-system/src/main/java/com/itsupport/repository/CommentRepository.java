
package com.itsupport.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import com.itsupport.model.Comment;

public interface CommentRepository extends MongoRepository<Comment, String> {

    List<Comment> findByTicketIdOrderByCreatedAtAsc(String ticketId);
}
