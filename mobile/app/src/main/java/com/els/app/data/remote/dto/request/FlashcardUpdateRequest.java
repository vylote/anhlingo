package com.els.app.data.remote.dto.request;

import com.google.gson.annotations.SerializedName;

import lombok.AllArgsConstructor;
import lombok.Data;

/** PUT /flashcards/:id — client chỉ báo "nhớ / chưa nhớ"; server quyết định trạng thái và lịch ôn. */
@Data
@AllArgsConstructor
public class FlashcardUpdateRequest {
    private Boolean remembered;

    /** Phút lệch về phía Đông UTC (Việt Nam +420). */
    @SerializedName("timezone_offset")
    private int timezoneOffset;
}