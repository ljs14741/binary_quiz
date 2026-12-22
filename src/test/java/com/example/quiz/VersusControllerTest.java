package com.example.quiz;

import com.example.quiz.entity.VersusItem;
import com.example.quiz.entity.VersusKind;
import com.example.quiz.repository.VersusItemRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class VersusControllerTest {

    private static final String DEFAULT_TITLE = "property=\"og:title\" content=\"둘 중 뭐가 더?\"";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private VersusItemRepository versusItemRepository;

    @AfterEach
    void clearItems() {
        versusItemRepository.deleteAll();
    }

    @Test
    void 항목이_없어도_화면이_열린다() throws Exception {
        open("/versus").andExpect(content().string(containsString("items: []")));
    }

    @Test
    void 항목과_질문이_화면에_실려_나간다() throws Exception {
        save(VersusKind.WEIGHT, "BOEING 747", "비행기", 183523);
        open("/versus")
                .andExpect(content().string(containsString("\"name\":\"BOEING 747\"")))
                .andExpect(content().string(containsString("\"WEIGHT\":\"")))
                .andExpect(content().string(containsString(DEFAULT_TITLE)));
    }

    @Test
    void 공유_주소는_정답_없이_그_문제를_제목으로_보여_준다() throws Exception {
        long movie = save(VersusKind.PEOPLE, "인터스텔라", "관객 수", 1034);
        long city = save(VersusKind.PEOPLE, "인천", "인구", 300);
        open("/versus?a=" + movie + "&b=" + city + "&utm_source=kakao")
                .andExpect(content().string(containsString(
                        "property=\"og:title\" content=\"인터스텔라 관객 수와 인천 인구, 뭐가 더 많을까?\"")))
                .andExpect(content().string(containsString("versus?a=" + movie + "&amp;b=" + city + "\"")))
                .andExpect(content().string(containsString("\"firstId\":" + movie)))
                .andExpect(content().string(containsString("rel=\"canonical\" href=\"https://quiz.binaryworld.kr/versus\"")));
    }

    @Test
    void 이상한_공유_주소는_일반_시작이_된다() throws Exception {
        long hippo = save(VersusKind.WEIGHT, "하마", "동물", 1500);
        long car = save(VersusKind.WEIGHT, "쏘나타", "자동차", 1500);
        long tower = save(VersusKind.HEIGHT, "에펠탑", "파리의 철탑", 330);
        String[] queries = {
                "a=" + hippo,
                "a=&b=",
                "a=" + hippo + "&b=999999",
                "a=" + hippo + "&b=" + tower,
                "a=" + hippo + "&b=" + hippo,
                "a=" + hippo + "&b=" + car,
                "a=abc&b=1.5",
                "a=99999999999999999999&b=-1",
                "a=" + hippo + "&a=" + car + "&b=" + tower
        };
        for (String query : queries) {
            open("/versus?" + query)
                    .andExpect(content().string(containsString("shared: null")))
                    .andExpect(content().string(containsString(DEFAULT_TITLE)));
        }
    }

    @Test
    void 이름의_특수문자가_화면을_깨지_않는다() throws Exception {
        long first = save(VersusKind.KCAL, "</script><b>\"M&M's\"", "과자", 230);
        long second = save(VersusKind.KCAL, "콜라", "음료", 100);
        open("/versus?a=" + first + "&b=" + second)
                .andExpect(content().string(not(containsString("</script><b>"))))
                .andExpect(content().string(containsString(
                        "content=\"&lt;/script&gt;&lt;b&gt;&quot;M&amp;M&#39;s&quot;와 콜라, 뭐가 열량이 더 높을까?\"")));
    }

    @Test
    void 첫_화면에_놀이로_가는_카드가_있다() throws Exception {
        open("/").andExpect(content().string(containsString("href=\"/versus\"")));
    }

    private ResultActions open(String url) throws Exception {
        return mockMvc.perform(get(url)).andExpect(status().isOk());
    }

    private long save(VersusKind kind, String name, String hint, double amount) {
        return versusItemRepository.save(VersusItem.builder()
                .kind(kind).name(name).hint(hint).emoji("🦛").amount(amount)
                .explanation("해설").sourceUrl("https://example.com").build()).getId();
    }
}
