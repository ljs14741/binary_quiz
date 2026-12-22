package com.example.quiz.service;

import com.example.quiz.dto.VersusItemResponse;
import com.example.quiz.dto.VersusSharedResponse;
import com.example.quiz.entity.VersusItem;
import com.example.quiz.entity.VersusKind;
import com.example.quiz.repository.VersusItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** "둘 중 뭐가 더?" 항목과 공유 문제를 만듦. 짝짓기와 채점은 브라우저(js/versus.js)가 함 */
@Service
@RequiredArgsConstructor
public class VersusService {

    // 끝소리에 받침이 있는 숫자(영 일 삼 육 칠 팔)와 알파벳(엘 엠 엔 알)
    private static final String FINAL_CONSONANT_CHARS = "013678LMNRlmnr";

    private final VersusItemRepository versusItemRepository;

    public List<VersusItemResponse> findItems() {
        return versusItemRepository.findAll(Sort.by("id")).stream().map(this::toResponse).toList();
    }

    public Map<VersusKind, String> findQuestions() {
        Map<VersusKind, String> questions = new EnumMap<>(VersusKind.class);
        Arrays.stream(VersusKind.values()).forEach(kind -> questions.put(kind, kind.getQuestion()));
        return questions;
    }

    // 주소에서 온 값이라 믿지 않음. 문제가 안 되는 짝이면 비워서 일반 시작으로 보냄
    public Optional<VersusSharedResponse> findShared(String firstId, String secondId) {
        Optional<VersusItem> first = findItem(firstId);
        Optional<VersusItem> second = findItem(secondId);
        if (first.isEmpty() || second.isEmpty() || !isPlayable(first.get(), second.get())) {
            return Optional.empty();
        }
        VersusItemResponse a = toResponse(first.get());
        VersusItemResponse b = toResponse(second.get());
        String title = a.shareName() + a.josa() + " " + b.shareName() + ", " + a.kind().getQuestion();
        return Optional.of(new VersusSharedResponse(a.id(), b.id(), title));
    }

    private Optional<VersusItem> findItem(String id) {
        try {
            return versusItemRepository.findById(Long.parseLong(id));
        } catch (NumberFormatException e) {
            return Optional.empty();
        }
    }

    // 종류가 같고 답이 하나로 갈리는 짝만 문제가 됨
    private boolean isPlayable(VersusItem first, VersusItem second) {
        return first.getKind() == second.getKind() && !first.getAmount().equals(second.getAmount());
    }

    private VersusItemResponse toResponse(VersusItem item) {
        // 인구와 관객 수가 섞이는 종류라 무엇의 수인지까지 있어야 제목이 말이 됨
        String shareName = item.getKind() == VersusKind.PEOPLE && !item.getHint().isBlank()
                ? item.getName() + " " + item.getHint()
                : item.getName();
        return new VersusItemResponse(item.getId(), item.getKind(), item.getName(), item.getHint(), item.getEmoji(),
                item.getAmount(), item.getExplanation(), shareName, getJosa(shareName));
    }

    private String getJosa(String word) {
        char last = word.charAt(word.length() - 1);
        boolean isHangul = last >= '가' && last <= '힣';
        boolean hasFinalConsonant = isHangul ? (last - '가') % 28 != 0 : FINAL_CONSONANT_CHARS.indexOf(last) >= 0;
        return hasFinalConsonant ? "과" : "와";
    }
}
