package com.exceptionpro.dto;

import java.util.List;

public class PostRequest {

    private String postDescription;
    private List<String> attachedMedia;
    private String visibility;

    // Getters and Setters
    public String getPostDescription() { return postDescription; }
    public void setPostDescription(String postDescription) { this.postDescription = postDescription; }

    public List<String> getAttachedMedia() { return attachedMedia; }
    public void setAttachedMedia(List<String> attachedMedia) { this.attachedMedia = attachedMedia; }

    public String getVisibility() { return visibility; }
    public void setVisibility(String visibility) { this.visibility = visibility; }
}
