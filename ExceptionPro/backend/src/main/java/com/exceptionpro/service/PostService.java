package com.exceptionpro.service;

import com.exceptionpro.dto.PostRequest;
import com.exceptionpro.dto.PostResponse;
import com.exceptionpro.entity.*;
import com.exceptionpro.repository.CommentRepository;
import com.exceptionpro.repository.PostRepository;
import com.exceptionpro.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class PostService {

    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final UserRepository userRepository;

    public PostService(PostRepository postRepository, CommentRepository commentRepository, UserRepository userRepository) {
        this.postRepository = postRepository;
        this.commentRepository = commentRepository;
        this.userRepository = userRepository;
    }

    public PostResponse createPost(PostRequest request, String userEmail) {
        User user = userRepository.findByEmailFetchProfiles(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        String name = resolveDisplayName(user);
        String avatar = "https://ui-avatars.com/api/?name=" + name.replace(" ", "+") + "&background=random";

        Post post = new Post();
        post.setId(UUID.randomUUID());
        post.setUser(user);
        post.setUserName(name);
        post.setProfilePicture(avatar);
        post.setAccountType(user.getAccountType() != null ? user.getAccountType() : "Unknown");
        post.setPostDescription(request.getPostDescription());
        
        if (request.getAttachedMedia() != null && !request.getAttachedMedia().isEmpty()) {
            post.setAttachedMedia(String.join(",", request.getAttachedMedia()));
        } else {
            post.setAttachedMedia("");
        }

        post.setVisibility(request.getVisibility() != null ? request.getVisibility() : "PUBLIC");
        post.setDateCreated(LocalDateTime.now());
        post.setLastUpdated(LocalDateTime.now());
        post.setStatus("ACTIVE");

        Post saved = postRepository.save(post);
        return mapToResponse(saved, user);
    }

    @Transactional(readOnly = true)
    public List<PostResponse> getFeed(String currentUserEmail) {
        User currentUser = userRepository.findByEmail(currentUserEmail).orElse(null);
        return postRepository.findByStatusOrderByDateCreatedDesc("ACTIVE").stream()
                .map(post -> mapToResponse(post, currentUser))
                .collect(Collectors.toList());
    }

    public void likePost(UUID postId, String userEmail) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new IllegalArgumentException("Post not found"));
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (post.getLikedByUsers().contains(user)) {
            post.getLikedByUsers().remove(user);
            post.setNumLikes(Math.max(0, post.getNumLikes() - 1));
        } else {
            post.getLikedByUsers().add(user);
            post.setNumLikes(post.getNumLikes() + 1);
        }
        postRepository.save(post);
    }

    public void addComment(UUID postId, String commentText, String userEmail) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new IllegalArgumentException("Post not found"));
        User user = userRepository.findByEmailFetchProfiles(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Comment comment = new Comment();
        comment.setId(UUID.randomUUID());
        comment.setPost(post);
        comment.setUser(user);
        comment.setUserName(resolveDisplayName(user));
        comment.setCommentText(commentText);
        comment.setDateCreated(LocalDateTime.now());

        commentRepository.save(comment);

        post.setNumComments(post.getNumComments() + 1);
        postRepository.save(post);
    }

    public void deletePost(UUID postId, String userEmail) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new IllegalArgumentException("Post not found"));
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        // Only author or admin can delete
        if (!post.getUser().getId().equals(user.getId()) && !"ROLE_ADMIN".equals(user.getRole())) {
            throw new IllegalArgumentException("Unauthorized to delete this post");
        }

        post.setStatus("DELETED");
        postRepository.save(post);
    }

    public void recordView(UUID postId) {
        Post post = postRepository.findById(postId).orElse(null);
        if (post != null) {
            post.setNumViews(post.getNumViews() + 1);
            postRepository.save(post);
        }
    }

    public void recordShare(UUID postId) {
        Post post = postRepository.findById(postId).orElse(null);
        if (post != null) {
            post.setNumShares(post.getNumShares() + 1);
            postRepository.save(post);
        }
    }

    private String resolveDisplayName(User user) {
        if ("Individual".equalsIgnoreCase(user.getAccountType()) && user.getIndividualProfile() != null) {
            return user.getIndividualProfile().getFirstName() + " " + user.getIndividualProfile().getLastName();
        } else if (user.getCorporateProfile() != null) {
            CorporateProfile cp = user.getCorporateProfile();
            if (cp.getOrganizationName() != null && !cp.getOrganizationName().isBlank()) {
                return cp.getOrganizationName();
            }
            return cp.getLegalName();
        }
        return user.getEmail();
    }

    private PostResponse mapToResponse(Post post, User currentUser) {
        PostResponse res = new PostResponse();
        res.setId(post.getId());
        res.setUserId(post.getUser().getId());
        res.setUserName(post.getUserName());
        res.setProfilePicture(post.getProfilePicture());
        res.setAccountType(post.getAccountType());
        res.setPostDescription(post.getPostDescription());

        if (post.getAttachedMedia() != null && !post.getAttachedMedia().isBlank()) {
            res.setAttachedMedia(Arrays.asList(post.getAttachedMedia().split(",")));
        } else {
            res.setAttachedMedia(new ArrayList<>());
        }

        res.setDateCreated(post.getDateCreated());
        res.setLastUpdated(post.getLastUpdated());
        res.setVisibility(post.getVisibility());
        res.setNumLikes(post.getNumLikes());
        res.setNumComments(post.getNumComments());
        res.setNumShares(post.getNumShares());
        res.setNumViews(post.getNumViews());
        res.setStatus(post.getStatus());

        res.setLikedByCurrentUser(currentUser != null && post.getLikedByUsers().contains(currentUser));

        List<Comment> comments = commentRepository.findByPostOrderByDateCreatedAsc(post);
        res.setComments(comments.stream().map(c -> {
            PostResponse.CommentResponse cr = new PostResponse.CommentResponse();
            cr.setId(c.getId());
            cr.setUserId(c.getUser().getId());
            cr.setUserName(c.getUserName());
            cr.setCommentText(c.getCommentText());
            cr.setDateCreated(c.getDateCreated());
            return cr;
        }).collect(Collectors.toList()));

        return res;
    }
}
