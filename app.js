// 1. 최상단에 현재 선택된 아티스트 폴더명을 기억할 전역 변수 추가
let currentArtistFolder = "";

// 페이지 로드 완료 시 아티스트 목록 가져오기 및 이벤트 리스너 등록 실행
document.addEventListener("DOMContentLoaded", () => {
  fetchArtistList();
  initResponsiveMenu(); // 삼단바 메뉴 제어 기능 초기화
});

// 2. 아티스트 목록 JSON 파일 로드 (data/artists.json)
function fetchArtistList() {
  fetch("data/artists.json")
    .then(response => {
      if (!response.ok) {
        throw new Error("아티스트 목록을 불러오는 중 오류가 발생했습니다.");
      }
      return response.json();
    })
    .then(data => {
      const sortedData = sortArtists(data);
      renderArtists(sortedData);
    })
    .catch(error => {
      console.error("아티스트 목록 로드 실패:", error);
    });
}

// 알파벳 순 정렬 함수 (문자열 배열 기준)
function sortArtists(data) {
  return data.sort((a, b) => a.localeCompare(b));
}

// 화면 왼쪽 영역에 아티스트 목록 렌더링
function renderArtists(artists) {
  const artistListUl = document.getElementById("artist-list");
  artistListUl.innerHTML = ""; // 초기화

  artists.forEach(artistEn => {
    const li = document.createElement("li");
    li.textContent = artistEn; 
    
    // 가수를 클릭하면 영문 이름을 넘겨주어 개별 상세 데이터를 가져옵니다.
    li.addEventListener("click", () => {
      loadArtistDetail(artistEn);
    });

    artistListUl.appendChild(li);
  });
}

// 3. 클릭된 아티스트의 전용 JSON 파일 개별 로드
function loadArtistDetail(artistEn) {
  // 💡 폴더 및 파일명 규칙을 위해 공백을 완전히 제거 (예: "Sekai no owari" ➔ "Sekainoowari")
  currentArtistFolder = artistEn.replace(/\s+/g, "");

  fetch(`data/${currentArtistFolder}.json`) 
    .then(response => {
      if (!response.ok) {
        throw new Error(`${currentArtistFolder}의 상세 데이터를 불러오는 중 오류가 발생했습니다.`);
      }
      return response.json();
    })
    .then(artistData => {
      displaySongList(artistData);
    })
    .catch(error => {
      console.error("상세 데이터 로드 실패:", error);
    });
}

// 4. 우측 영역에 곡 목록 버튼 렌더링
function displaySongList(artistData) {
  const title = document.getElementById("selected-artist-title");
  title.textContent = `${artistData.artistKo}의 곡 목록`;

  const songListDiv = document.getElementById("song-list");
  songListDiv.innerHTML = ""; 

  if (artistData.songs && artistData.songs.length > 0) {
    const sortedSongs = artistData.songs.sort((a, b) => a.titleEn.localeCompare(b.titleEn));

    sortedSongs.forEach(song => {
      if (!song.titleEn) return;

      const btn = document.createElement("button");
      btn.className = "song-btn";
      btn.textContent = song.titleEn;
      
      // 곡 버튼 클릭 시 가사 표시 함수 호출
      btn.addEventListener("click", () => {
        showLyrics(song);
      });

      songListDiv.appendChild(btn);
    });
  } else {
    const emptyMsg = document.createElement("p");
    emptyMsg.textContent = "등록된 곡이 없습니다.";
    emptyMsg.style.color = "#888";
    songListDiv.appendChild(emptyMsg);
  }

  // 가수를 새로 선택하면 하단의 가사 섹션은 다시 숨김
  document.getElementById("lyrics-section").classList.add("hidden");
}

// 5. 곡 클릭 시 지정된 아티스트 폴더 내의 곡명.txt 파일을 가져와 서식 그대로 출력
function showLyrics(song) {
  const lyricsSection = document.getElementById("lyrics-section");
  const detailTitle = document.getElementById("detail-song-title");
  const detailTj = document.getElementById("detail-tj-number");
  const lyricsContainer = document.getElementById("lyrics-container");

  // 상단 정보 매핑
  detailTitle.textContent = song.titleEn;
  detailTj.textContent = song.tjNumber ? `TJ: ${song.tjNumber}` : "TJ: -";

  // 가사 파일명 매핑을 위해 곡 제목의 공백 제거 (단, 파일 시스템 대소문자 구분을 위해 소문자 처리는 하지 않음)
  // 예: "Death Magic" ➔ "DeathMagic"
  const songFileName = song.titleEn.replace(/\s+/g, "");

  // 💡 data/lyrics/아티스트폴더/곡파일명.txt 경로로 원문 텍스트 파일 호출
  fetch(`data/lyrics/${currentArtistFolder}/${songFileName}.txt`)
    .then(response => {
      if (!response.ok) {
        throw new Error("등록된 가사 파일이 없거나 파일명이 일치하지 않습니다.");
      }
      return response.text(); // json이 아닌 순수 텍스트로 로드
    })
    .then(text => {
      // <pre> 태그를 이용해 메모장에 적힌 줄바꿈, 띄어쓰기, 한자를 손상 없이 그대로 출력
      lyricsContainer.innerHTML = `<pre style="font-family: inherit; font-size: 1rem; color: #333; white-space: pre-wrap; line-height: 1.8; margin: 0;">${text}</pre>`;
    })
    .catch(error => {
      console.warn(error.message);
      lyricsContainer.textContent = "등록된 가사가 없습니다.";
    });

  // 가사 영역 노출
  lyricsSection.classList.remove("hidden");
}

// 6. [추가] 모바일 및 소형 화면용 삼단바 메뉴 토글 제어 기능
function initResponsiveMenu() {
  const menuBtn = document.getElementById("menu-toggle-btn");
  const sidebar = document.getElementById("sidebar"); // 💡 본인의 아티스트 감싸는 박스 ID로 매칭하세요!

  if (menuBtn && sidebar) {
    // 삼단바 버튼 클릭 시 사이드바 토글 (active 클래스 추가/제거)
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      sidebar.classList.toggle("active");
    });

    // 아티스트 목록 영역(사이드바) 바깥의 화면을 클릭하면 사이드바를 자동으로 닫기
    document.addEventListener("click", (e) => {
      if (!sidebar.contains(e.target) && e.target !== menuBtn) {
        sidebar.classList.remove("active");
      }
    });

    // 아티스트 이름(li)을 선택해 클릭했을 때도 사이드바가 슥 닫히도록 처리
    sidebar.addEventListener("click", (e) => {
      if (e.target.tagName === "LI") {
        sidebar.classList.remove("active");
      }
    });
  }
}