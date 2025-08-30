// src/App.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useDropzone } from 'react-dropzone';
import './App.css';

function App() {
  const [persons, setPersons] = useState([]);
  const [selectedPersons, setSelectedPersons] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState(null);
  const [activeTab, setActiveTab] = useState('persons');
  const [personName, setPersonName] = useState('');
  const [personPhotos, setPersonPhotos] = useState([]);
  const [uploadingPerson, setUploadingPerson] = useState(false);
  const [popupMatch, setPopupMatch] = useState(null);

  useEffect(() => {
    fetchPersons();
  }, []);

  const fetchPersons = async () => {
    try {
      const response = await axios.get('/api/persons');
      setPersons(response.data);
    } catch (error) {
      console.error('Error fetching persons:', error);
      alert('Failed to fetch persons');
    }
  };

  const handlePersonPhotos = (acceptedFiles) => {
    setPersonPhotos(acceptedFiles);
  };

  const createPerson = async () => {
    if (!personName.trim() || personPhotos.length === 0) {
      alert('Please enter a name and select at least one photo');
      return;
    }

    setUploadingPerson(true);
    const formData = new FormData();
    formData.append('name', personName);
    
    personPhotos.forEach(photo => {
      formData.append('photos', photo);
    });

    try {
      const response = await axios.post('/api/persons', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      alert(`Person created successfully! Found ${response.data.facesCount} face encodings.`);
      setPersonName('');
      setPersonPhotos([]);
      fetchPersons();
    } catch (error) {
      console.error('Error creating person:', error);
      alert(error.response?.data?.error || 'Failed to create person');
    } finally {
      setUploadingPerson(false);
    }
  };

  const handlePersonSelection = (personId) => {
    setSelectedPersons(prev => 
      prev.includes(personId)
        ? prev.filter(id => id !== personId)
        : [...prev, personId]
    );
  };

  const handleVideoUpload = (acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      setVideoFile(acceptedFiles[0]);
    }
  };

  const processVideo = async () => {
    if (!videoFile || selectedPersons.length === 0) {
      alert('Please select a video file and at least one person to search for');
      return;
    }

    setProcessing(true);
    setResults(null);

    const formData = new FormData();
    formData.append('video', videoFile);
    formData.append('personIds', selectedPersons.join(','));

    try {
      const response = await axios.post('/api/process-video', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setResults(response.data);
      setActiveTab('results');
    } catch (error) {
      console.error('Error processing video:', error);
      alert(error.response?.data?.error || 'Failed to process video');
    } finally {
      setProcessing(false);
    }
  };

  const deletePerson = async (personId, personName) => {
    if (window.confirm(`Are you sure you want to delete ${personName}?`)) {
      try {
        await axios.delete(`/api/persons/${personId}`);
        alert('Person deleted successfully');
        fetchPersons();
        setSelectedPersons(prev => prev.filter(id => id !== personId));
      } catch (error) {
        console.error('Error deleting person:', error);
        alert('Failed to delete person');
      }
    }
  };

  const openPopup = (match, personName) => {
    setPopupMatch({ ...match, personName });
  };

  const closePopup = () => {
    setPopupMatch(null);
  };

  // Face Popup Modal Component
  const FacePopupModal = ({ match, onClose }) => {
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });

    if (!match) return null;

    const handleImageLoad = (e) => {
      setImageLoaded(true);
      setImageDimensions({
        width: e.target.naturalWidth,
        height: e.target.naturalHeight
      });
    };

    const handleOverlayClick = (e) => {
      if (e.target === e.currentTarget) {
        onClose();
      }
    };

    const getImageUrl = () => {
      // Try multiple possible paths
      if (match.frame) {
        return `http://localhost:5000${match.frame}`;
      }
      return null;
    };

    return (
      <div className="popup-overlay" onClick={handleOverlayClick}>
        <div className="popup-content">
          <div className="popup-header">
            <h3>👤 {match.personName}</h3>
            <button className="popup-close" onClick={onClose}>
              ✕
            </button>
          </div>
          
          <div className="popup-body">
            <div className="popup-image-container">
              {getImageUrl() ? (
                <div className="popup-frame-wrapper">
                  <img 
                    src={getImageUrl()}
                    alt={`${match.personName} at ${match.timestampFormatted}`}
                    className="popup-frame-image"
                    onLoad={handleImageLoad}
                    onError={(e) => {
                      console.error('Error loading popup image:', e);
                    }}
                  />
                  
                  {/* Face highlight overlay in popup */}
                  {imageLoaded && match.boundingBox && (
                    <div
                      className="popup-face-highlight"
                      style={{
                        position: 'absolute',
                        border: '4px solid #ffeb3b',
                        backgroundColor: 'rgba(255, 235, 59, 0.2)',
                        borderRadius: '8px',
                        pointerEvents: 'none',
                        boxShadow: '0 0 20px rgba(255, 235, 59, 0.8), inset 0 0 15px rgba(255, 235, 59, 0.3)',
                        left: `${(match.boundingBox.x / imageDimensions.width) * 100}%`,
                        top: `${(match.boundingBox.y / imageDimensions.height) * 100}%`,
                        width: `${(match.boundingBox.width / imageDimensions.width) * 100}%`,
                        height: `${(match.boundingBox.height / imageDimensions.height) * 100}%`,
                        transition: 'all 0.3s ease',
                        animation: 'popupHighlightPulse 2s infinite'
                      }}
                    >
                      {/* Enhanced confidence badge for popup */}
                      <div
                        className="popup-confidence-badge"
                        style={{
                          position: 'absolute',
                          top: '-35px',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          background: 'linear-gradient(135deg, #ffeb3b 0%, #ffc107 100%)',
                          color: '#333',
                          padding: '8px 16px',
                          borderRadius: '20px',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          whiteSpace: 'nowrap',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                          border: '2px solid rgba(255, 255, 255, 0.8)',
                          zIndex: 1000
                        }}
                      >
                        🎯 {(match.confidence * 100).toFixed(1)}%
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="popup-no-image">
                  🖼️ No image available
                </div>
              )}
            </div>
            
            <div className="popup-details">
              <div className="popup-detail-item">
                <span className="popup-detail-label">⏰ Timestamp:</span>
                <span className="popup-detail-value">
                  {match.timestampFormatted || `${Math.floor(match.timestamp / 60)}:${(Math.floor(match.timestamp % 60)).toString().padStart(2, '0')}`}
                </span>
              </div>
              <div className="popup-detail-item">
                <span className="popup-detail-label">🎯 Confidence:</span>
                <span className={`popup-detail-value confidence-${
                  match.confidence > 0.9 ? 'high' : 
                  match.confidence > 0.7 ? 'medium' : 'low'
                }`}>
                  {(match.confidence * 100).toFixed(1)}%
                </span>
              </div>
              {match.boundingBox && (
                <div className="popup-detail-item">
                  <span className="popup-detail-label">📍 Face Position:</span>
                  <span className="popup-detail-value">
                    x: {match.boundingBox.x}, y: {match.boundingBox.y}, 
                    size: {match.boundingBox.width}×{match.boundingBox.height}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Component for displaying frame with face highlighting
  const FrameWithHighlight = ({ match, personName }) => {
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });

    const handleImageLoad = (e) => {
      setImageLoaded(true);
      setImageDimensions({
        width: e.target.naturalWidth,
        height: e.target.naturalHeight
      });
    };

    const handleImageClick = () => {
      openPopup(match, personName);
    };

    const getImageUrl = () => {
      if (match.frame) {
        return `http://localhost:5000${match.frame}`;
      }
      return null;
    };

    return (
      <div className="match-frame-container">
        <div className="match-frame-wrapper" style={{ position: 'relative', display: 'inline-block' }}>
          {getImageUrl() ? (
            <>
              <img 
                src={getImageUrl()}
                alt={`${personName} at ${match.timestampFormatted || Math.floor(match.timestamp / 60) + ':' + (Math.floor(match.timestamp % 60)).toString().padStart(2, '0')}`}
                className={`frame-thumbnail ${!imageLoaded ? 'loading' : ''}`}
                onClick={handleImageClick}
                onLoad={handleImageLoad}
                style={{ cursor: 'pointer' }}
              />
              
              {/* Face highlight overlay */}
              {/* {imageLoaded && match.boundingBox && (
                <div
                  className="face-highlight"
                  style={{
                    position: 'absolute',
                    border: '3px solid #ffeb3b',
                    backgroundColor: 'rgba(255, 235, 59, 0.2)',
                    borderRadius: '4px',
                    pointerEvents: 'none',
                    boxShadow: '0 0 10px rgba(255, 235, 59, 0.6)',
                    left: `${(match.boundingBox.x / imageDimensions.width) * 100}%`,
                    top: `${(match.boundingBox.y / imageDimensions.height) * 100}%`,
                    width: `${(match.boundingBox.width / imageDimensions.width) * 100}%`,
                    height: `${(match.boundingBox.height / imageDimensions.height) * 100}%`,
                    transition: 'all 0.3s ease'
                  }}
                >
                  <div
                    className="confidence-badge"
                    style={{
                      position: 'absolute',
                      top: '-25px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      backgroundColor: '#ffeb3b',
                      color: '#333',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      whiteSpace: 'nowrap',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                    }}
                  >
                    {(match.confidence * 100).toFixed(1)}%
                  </div>
                </div>
              )} */}
              
              {/* Click indicator */}
              <div className="click-indicator">
                🔍 Click to enlarge
              </div>
            </>
          ) : (
            <div className="frame-placeholder" onClick={handleImageClick}>
              🖼️ No image available
            </div>
          )}
        </div>
      </div>
    );
  };

  const PhotoDropzone = ({ onDrop, files, title }) => {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
      onDrop,
      accept: {
        'image/*': ['.jpeg', '.jpg', '.png', '.gif']
      },
      multiple: true
    });

    return (
      <div className="dropzone-container">
        <h4>{title}</h4>
        <div
          {...getRootProps()}
          className={`dropzone ${isDragActive ? 'active' : ''}`}
        >
          <input {...getInputProps()} />
          {isDragActive ? (
            <p>Drop photos here...</p>
          ) : (
            <p>Drag & drop photos here, or click to select</p>
          )}
        </div>
        {files.length > 0 && (
          <div className="file-list">
            <p>Selected files:</p>
            <ul>
              {files.map((file, index) => (
                <li key={index}>{file.name}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  const VideoDropzone = ({ onDrop, file }) => {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
      onDrop,
      accept: {
        'video/*': ['.mp4', '.avi', '.mov', '.mkv', '.wmv']
      },
      multiple: false
    });

    return (
      <div className="dropzone-container">
        <h4>Upload Video</h4>
        <div
          {...getRootProps()}
          className={`dropzone ${isDragActive ? 'active' : ''}`}
        >
          <input {...getInputProps()} />
          {isDragActive ? (
            <p>Drop video here...</p>
          ) : (
            <p>Drag & drop video here, or click to select</p>
          )}
        </div>
        {file && (
          <div className="file-info">
            <p>Selected: {file.name}</p>
            <p>Size: {(file.size / (1024 * 1024)).toFixed(2)} MB</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>🔍 Face Recognition System</h1>
        <p>Upload photos to create person profiles, then search for them in videos</p>
      </header>

      <nav className="nav-tabs">
        <button
          className={activeTab === 'persons' ? 'active' : ''}
          onClick={() => setActiveTab('persons')}
        >
          👥 Manage Persons
        </button>
        <button
          className={activeTab === 'search' ? 'active' : ''}
          onClick={() => setActiveTab('search')}
        >
          🎥 Search Videos
        </button>
        <button
          className={activeTab === 'results' ? 'active' : ''}
          onClick={() => setActiveTab('results')}
          disabled={!results}
        >
          📊 Results
        </button>
      </nav>

      <main className="main-content">
        {activeTab === 'persons' && (
          <div className="tab-content">
            <div className="section">
              <h2>Add New Person</h2>
              <div className="form-group">
                <label htmlFor="personName">Person Name:</label>
                <input
                  id="personName"
                  type="text"
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="Enter person's name"
                />
              </div>
              
              <PhotoDropzone
                onDrop={handlePersonPhotos}
                files={personPhotos}
                title="Select Photos of This Person"
              />
              
              <button
                onClick={createPerson}
                disabled={uploadingPerson || !personName.trim() || personPhotos.length === 0}
                className="btn btn-primary"
              >
                {uploadingPerson ? 'Creating Person...' : 'Create Person'}
              </button>
            </div>

            <div className="section">
              <h2>Existing Persons ({persons.length})</h2>
              {persons.length === 0 ? (
                <p className="empty-state">No persons created yet. Add some photos above to get started!</p>
              ) : (
                <div className="persons-grid">
                  {persons.map((person) => (
                    <div key={person._id} className="person-card">
                      <h4>{person.name}</h4>
                      <p className="person-date">
                        Created: {new Date(person.createdAt).toLocaleDateString()}
                      </p>
                      <button
                        onClick={() => deletePerson(person._id, person.name)}
                        className="btn btn-danger btn-small"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'search' && (
          <div className="tab-content">
            <div className="section">
              <h2>Select Persons to Search For</h2>
              {persons.length === 0 ? (
                <p className="empty-state">
                  No persons available. Please create some persons first in the "Manage Persons" tab.
                </p>
              ) : (
                <div className="persons-selection">
                  {persons.map((person) => (
                    <label key={person._id} className="person-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedPersons.includes(person._id)}
                        onChange={() => handlePersonSelection(person._id)}
                      />
                      {person.name}
                    </label>
                  ))}
                  <p className="selection-info">
                    Selected: {selectedPersons.length} person(s)
                  </p>
                </div>
              )}
            </div>

            <div className="section">
              <VideoDropzone
                onDrop={handleVideoUpload}
                file={videoFile}
              />
            </div>

            <div className="section">
              <button
                onClick={processVideo}
                disabled={processing || !videoFile || selectedPersons.length === 0}
                className="btn btn-primary btn-large"
              >
                {processing ? '🔄 Processing Video...' : '🔍 Search for Faces'}
              </button>
              
              {processing && (
                <div className="processing-info">
                  <p>⏳ This may take a few minutes depending on video length...</p>
                  <p>💡 The system extracts frames and analyzes each one for faces</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'results' && results && (
          <div className="tab-content">
            <div className="section">
              <h2>🎯 Search Results</h2>
              
              <div className="results-summary">
                <div className="summary-card">
                  <h4>📹 Video Processed</h4>
                  <p>Total matches found: {results.totalMatches}</p>
                  <p>Persons detected: {results.results.length}</p>
                </div>
              </div>

              {results.results.length === 0 ? (
                <div className="no-results">
                  <h3>😞 No matches found</h3>
                  <p>The selected persons were not detected in this video.</p>
                  <ul>
                    <li>Try with different photos (clearer, front-facing)</li>
                    <li>Ensure good lighting in reference photos</li>
                    <li>Check if the person appears clearly in the video</li>
                  </ul>
                </div>
              ) : (
                <div className="results-list">
                  {results.results.map((personResult) => (
                    <div key={personResult.personId} className="person-result">
                      <h3>👤 {personResult.personName}</h3>
                      <p className="match-count">
                        Found in {personResult.matches.length} time(s)
                      </p>
                      
                      <div className="matches-timeline">
                        {personResult.matches.map((match, index) => (
                          <div key={index} className="match-item-with-image">
                            <FrameWithHighlight 
                              match={match} 
                              personName={personResult.personName}
                            />
                            <div className="match-details">
                              <div className="match-time">
                                ⏰ {match.timestampFormatted || `${Math.floor(match.timestamp / 60)}:${(Math.floor(match.timestamp % 60)).toString().padStart(2, '0')}`}
                              </div>
                              <div className={`match-confidence ${
                                match.confidence > 0.9 ? 'high-confidence' : 
                                match.confidence > 0.7 ? 'medium-confidence' : 'low-confidence'
                              }`}>
                                🎯 {(match.confidence * 100).toFixed(1)}% confidence
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Face Popup Modal */}
      {popupMatch && (
        <FacePopupModal 
          match={popupMatch} 
          onClose={closePopup}
        />
      )}

      <footer className="App-footer">
        <p>Built with React + Node.js + Face++ API</p>
      </footer>
    </div>
  );
}

export default App;